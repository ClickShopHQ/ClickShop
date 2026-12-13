/**
 * The storefront's `next/image` loader (next.config.js `images.loaderFile`). Next does NOT resize anything itself
 * (no image optimizer running in a small store's memory): the store backend already wrote WebP copies of every
 * uploaded picture at 400 / 800 / 1600 px (apps/backend src/lib/image-variants.ts — keep the widths and the naming
 * in step). For each width in a `srcset`, this names the smallest copy at least that wide, so a phone downloads the
 * 400 px copy and a desktop the 800 or 1600 one instead of the full upload.
 *
 * Only Medusa uploads are touched: `…/static/<13-digit time>-<name>.(jpg|jpeg|png|webp|avif)` with no query.
 * Anything else (theme pictures in /public, other hosts, GIF, SVG) is returned as it is. A copy not made yet is
 * redirected by the backend to its original, so a picture is never broken.
 *
 * Runs in the browser too: keep it free of imports.
 */

export const VARIANT_WIDTHS = [400, 800, 1600] as const

const UPLOAD = /\/static\/(?:[^/?#]+\/)*\d{13}-[^/?#]+\.(?:jpe?g|png|webp|avif)$/i

export function variantSrc(src: string, width: number): string {
  if (typeof src !== "string" || !src || src.includes("?") || src.includes("#")) return src
  if (!UPLOAD.test(src) || /\/private-[^/]*$/.test(src) || /\.w\d+\.webp$/i.test(src)) return src
  const w = VARIANT_WIDTHS.find((v) => v >= width) ?? VARIANT_WIDTHS[VARIANT_WIDTHS.length - 1]
  return `${src}.w${w}.webp`
}

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  return variantSrc(src, width)
}
