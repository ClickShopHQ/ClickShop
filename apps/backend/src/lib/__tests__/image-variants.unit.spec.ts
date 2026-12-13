import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { isResizableKey, originalPathOfVariant, variantKey } from '../image-variants'
import { backfillVariants, deleteVariants, findMissing, makeVariants } from '../image-resize'

describe('image variant names', () => {
  it('resizes public jpg/png/webp/avif only', () => {
    expect(isResizableKey('1765620000000-shirt.jpg')).toBe(true)
    expect(isResizableKey('1765620000000-Shirt.JPEG')).toBe(true)
    expect(isResizableKey('dir/1765620000000-a.png')).toBe(true)
    expect(isResizableKey('1765620000000-a.gif')).toBe(false)
    expect(isResizableKey('1765620000000-a.svg')).toBe(false)
    expect(isResizableKey('private-1765620000000-a.jpg')).toBe(false)
    expect(isResizableKey('1765620000000-a.jpg.w800.webp')).toBe(false)
    expect(variantKey('1765620000000-a.jpg', 400)).toBe('1765620000000-a.jpg.w400.webp')
  })

  it('maps a copy URL back to its original', () => {
    expect(originalPathOfVariant('/static/1765620000000-a.jpg.w800.webp')).toBe('/static/1765620000000-a.jpg')
    expect(originalPathOfVariant('/static/1765620000000-%D7%97%D7%95%D7%9C%D7%A6%D7%94.png.w400.webp')).toBe(
      '/static/1765620000000-%D7%97%D7%95%D7%9C%D7%A6%D7%94.png'
    )
    expect(originalPathOfVariant('/static/sub/1765620000000-a.webp.w1600.webp')).toBe('/static/sub/1765620000000-a.webp')
  })

  it.each([
    '/static/1765620000000-a.jpg',
    '/static/1765620000000-a.jpg.w500.webp',
    '/static/1765620000000-a.gif.w400.webp',
    '/static/../etc/passwd.jpg.w400.webp',
    '/static/%2e%2e/x.jpg.w400.webp',
    '/static/a%2f..%2fb.jpg.w400.webp',
    '/static/a%5c..%5cb.jpg.w400.webp',
    '/static//x.jpg.w400.webp',
    '/static/x.jpg.w400.webp?x=1',
    '/other/x.jpg.w400.webp',
    '/static/private-1-x.jpg.w400.webp',
    '/static/%E0%A4%A.jpg.w400.webp',
  ])('refuses %s', (p) => expect(originalPathOfVariant(p)).toBeNull())
})

describe('making the copies (sharp)', () => {
  let dir: string
  beforeAll(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'imgv-'))
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sharp = require('sharp')
    await sharp({ create: { width: 2400, height: 1600, channels: 3, background: { r: 200, g: 40, b: 40 } } })
      .jpeg({ quality: 92 })
      .toFile(path.join(dir, '1765620000000-big.jpg'))
    await sharp({ create: { width: 300, height: 200, channels: 4, background: { r: 0, g: 0, b: 255, alpha: 0.5 } } })
      .png()
      .toFile(path.join(dir, '1765620000001-small.png'))
    await fs.writeFile(path.join(dir, '1765620000002-broken.jpg'), 'not an image')
    await fs.writeFile(path.join(dir, '1765620000003-anim.gif'), 'GIF89a')
  })
  afterAll(async () => {
    await fs.rm(dir, { recursive: true, force: true })
  })

  it('writes 3 WebP copies at the right widths, never wider than the original', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sharp = require('sharp')
    expect(await makeVariants(dir, '1765620000000-big.jpg')).toBe(3)
    for (const [w, want] of [[400, 400], [800, 800], [1600, 1600]] as const) {
      const m = await sharp(path.join(dir, `1765620000000-big.jpg.w${w}.webp`)).metadata()
      expect(m.format).toBe('webp')
      expect(m.width).toBe(want)
    }
    expect(await makeVariants(dir, '1765620000000-big.jpg')).toBe(0) // already there
    expect(await makeVariants(dir, '1765620000001-small.png')).toBe(3)
    const s = await sharp(path.join(dir, '1765620000001-small.png.w1600.webp')).metadata()
    expect(s.width).toBe(300)
  })

  it('skips what it cannot read, finds what is missing, backfills, deletes', async () => {
    const warns: string[] = []
    expect(await makeVariants(dir, '1765620000002-broken.jpg', { warn: (m) => warns.push(m) })).toBe(0)
    expect(warns.length).toBe(1)
    await fs.rm(path.join(dir, '1765620000000-big.jpg.w800.webp'))
    expect((await findMissing(dir)).sort()).toEqual(['1765620000000-big.jpg', '1765620000002-broken.jpg'])
    const r = await backfillVariants(dir, { warn: () => {} })
    expect(r).toEqual({ images: 2, written: 1 })
    await deleteVariants(dir, '1765620000000-big.jpg')
    const left = await fs.readdir(dir)
    expect(left.filter((f) => f.startsWith('1765620000000-big.jpg.'))).toEqual([])
    expect(left).toContain('1765620000000-big.jpg')
  })
})
