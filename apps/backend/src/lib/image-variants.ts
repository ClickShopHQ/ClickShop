/**
 * Smaller WebP copies of uploaded product images — the naming rules, shared by the upload provider
 * (src/modules/file-local-resized), the backfill (src/lib/image-resize.ts), the `/static` fallback
 * (src/api/middlewares.ts) and, as a copy, the storefront's image loader (apps/storefront/src/lib/image-loader.ts).
 *
 *   <key>              the original, as uploaded (`1765620000000-shirt.jpg`)
 *   <key>.w400.webp    400 px wide (never wider than the original)
 *   <key>.w800.webp
 *   <key>.w1600.webp
 *
 * Pure: no I/O here.
 */

export const VARIANT_WIDTHS = [400, 800, 1600] as const
export type VariantWidth = (typeof VARIANT_WIDTHS)[number]

/** Formats we make copies of. GIF (may be animated), SVG (already small, vector) and the rest are served as they are. */
const RESIZABLE_EXT = /\.(jpe?g|png|webp|avif)$/i
const VARIANT_SUFFIX = /\.w(400|800|1600)\.webp$/

export function isVariantKey(key: string): boolean {
  return VARIANT_SUFFIX.test(key)
}

/** A PUBLIC upload whose copies we make: an image format we read, not a private file, not itself a copy. */
export function isResizableKey(key: string): boolean {
  if (!key || isVariantKey(key)) return false
  const base = key.split('/').pop() || ''
  if (base.startsWith('private-')) return false
  return RESIZABLE_EXT.test(base)
}

export function variantKey(key: string, width: VariantWidth): string {
  return `${key}.w${width}.webp`
}

/**
 * `/static/<path>.w800.webp` → `/static/<path>` (still URL-encoded, as it came), or null for anything else.
 * Used ONLY to build a redirect, never a file path — but still refuses `.`/`..` segments, backslashes, NULs and
 * encoded slashes, so the answer can only ever name a file under /static.
 */
export function originalPathOfVariant(urlPath: string): string | null {
  if (typeof urlPath !== 'string' || urlPath.length > 1024) return null
  const m = /^\/static\/([^?#]+)\.w(?:400|800|1600)\.webp$/.exec(urlPath)
  if (!m) return null
  const rest = m[1]
  if (/\\|%2f|%5c|%00|\0/i.test(rest)) return null
  const segments = rest.split('/')
  for (const s of segments) {
    let d: string
    try {
      d = decodeURIComponent(s)
    } catch {
      return null
    }
    if (!s || d === '.' || d === '..' || d.includes('/') || d.includes('\\')) return null
  }
  if (!isResizableKey(segments.map((s) => decodeURIComponent(s)).join('/'))) return null
  return `/static/${rest}`
}
