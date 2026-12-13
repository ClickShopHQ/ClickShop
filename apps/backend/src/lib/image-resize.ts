import fs from 'node:fs/promises'
import path from 'node:path'
import { isResizableKey, isVariantKey, VARIANT_WIDTHS, variantKey } from './image-variants'

/**
 * Makes the WebP copies of an uploaded image (names: ./image-variants.ts), ONE image and ONE width at a time, so a
 * small store (a few hundred MB for the whole backend) never holds more than one decoded picture.
 *
 * - sharp runs with one libvips thread and no cache; JPEGs are decoded already shrunk (libvips shrink-on-load).
 * - Pictures over 50 megapixels are left alone (the original is served).
 * - Each copy is written to a temp name and renamed, so a half-written file is never served.
 * - sharp is loaded on first use; if it cannot load (an unsupported platform) the store works on, with originals.
 */

type Logger = { info?: (m: string) => void; warn: (m: string) => void }

const MAX_PIXELS = 50_000_000
const WEBP_QUALITY = 78

let sharpLib: any | null | undefined
function loadSharp(logger?: Logger): any | null {
  if (sharpLib !== undefined) return sharpLib
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const s = require('sharp')
    s.concurrency(1)
    s.cache(false)
    sharpLib = s
  } catch (e: any) {
    logger?.warn(`image variants: sharp could not load, originals are served as they are (${e?.message ?? e})`)
    sharpLib = null
  }
  return sharpLib
}

/** The upload folder, exactly as medusa-config.ts gives it to the file provider. */
export function uploadDir(env: Record<string, string | undefined> = process.env): string {
  return path.resolve(env.STORE_UPLOAD_DIR || env.UPLOAD_DIR || 'static')
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}

/**
 * Writes every missing copy of `<dir>/<key>`. Returns how many it wrote. Never throws: a picture sharp cannot read is
 * logged and skipped (its original is served).
 */
export async function makeVariants(dir: string, key: string, logger?: Logger): Promise<number> {
  if (!isResizableKey(key)) return 0
  const sharp = loadSharp(logger)
  if (!sharp) return 0
  const src = path.resolve(dir, key)
  if (path.relative(path.resolve(dir), src).startsWith('..')) return 0
  let made = 0
  try {
    const meta = await sharp(src, { limitInputPixels: MAX_PIXELS }).metadata()
    if (!meta?.width || !meta?.height) return 0
    if ((meta.pages ?? 1) > 1) return 0 // animated WebP/AVIF: a still copy would lose the animation
    for (const width of VARIANT_WIDTHS) {
      const out = path.resolve(dir, variantKey(key, width))
      if (await exists(out)) continue
      const tmp = `${out}.${process.pid}.tmp`
      try {
        await sharp(src, { limitInputPixels: MAX_PIXELS, sequentialRead: true })
          .rotate() // honour the camera's EXIF orientation; the copy carries no EXIF
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: WEBP_QUALITY, effort: 4 })
          .toFile(tmp)
        await fs.rename(tmp, out)
        made++
      } finally {
        await fs.rm(tmp, { force: true }).catch(() => {})
      }
    }
  } catch (e: any) {
    logger?.warn(`image variants: skipped ${key}: ${e?.message ?? e}`)
  }
  return made
}

/** Removes the copies of `<dir>/<key>` (when the original is deleted). Missing ones are fine. */
export async function deleteVariants(dir: string, key: string): Promise<void> {
  if (!isResizableKey(key)) return
  await Promise.all(
    VARIANT_WIDTHS.map((w) => fs.rm(path.resolve(dir, variantKey(key, w)), { force: true }).catch(() => {}))
  )
}

// ONE queue for the whole process: uploads, the scheduled backfill and the script all line up here.
let chain: Promise<unknown> = Promise.resolve()
const queued = new Set<string>()

/** Queues the copies of one upload; the upload itself does not wait for them. */
export function queueVariants(dir: string, key: string, logger?: Logger): Promise<number> {
  const id = path.resolve(dir, key)
  if (queued.has(id) || !isResizableKey(key)) return Promise.resolve(0)
  queued.add(id)
  const run = chain.then(() => makeVariants(dir, key, logger)).finally(() => queued.delete(id))
  chain = run.catch(() => undefined)
  return run
}

/** Every original in `dir` (recursively, at most `limit` files looked at) that is missing at least one copy. */
export async function findMissing(dir: string, limit = 20_000): Promise<string[]> {
  const out: string[] = []
  const root = path.resolve(dir)
  let seen = 0
  const walk = async (rel: string, depth: number): Promise<void> => {
    if (depth > 4 || seen >= limit) return
    let entries: import('node:fs').Dirent[]
    try {
      entries = await fs.readdir(path.join(root, rel), { withFileTypes: true })
    } catch {
      return
    }
    const names = new Set(entries.map((e) => e.name))
    for (const e of entries) {
      if (++seen > limit) return
      const key = rel ? `${rel}/${e.name}` : e.name
      if (e.isDirectory()) {
        await walk(key, depth + 1)
        continue
      }
      if (!e.isFile() || isVariantKey(e.name) || !isResizableKey(key)) continue
      if (VARIANT_WIDTHS.some((w) => !names.has(variantKey(e.name, w)))) out.push(key)
    }
  }
  await walk('', 0)
  return out
}

/** Makes every missing copy under `dir`, one picture at a time through the shared queue. */
export async function backfillVariants(dir: string, logger?: Logger): Promise<{ images: number; written: number }> {
  const missing = await findMissing(dir)
  let written = 0
  for (const key of missing) written += await queueVariants(dir, key, logger)
  return { images: missing.length, written }
}
