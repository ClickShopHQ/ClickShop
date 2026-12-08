// Next hands non-ASCII route segments over still percent-encoded (a Hebrew handle arrives as %D7%9E...), while
// Medusa stores the handle decoded, so every handle lookup decodes first. A malformed escape is kept as-is.
export function decodeHandle(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}
