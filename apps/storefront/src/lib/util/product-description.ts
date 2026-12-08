import sanitizeHtml from "sanitize-html"

/**
 * A product description is plain text (typed in the admin) or HTML (imported from Shopify, which stores
 * `body_html`). "empty" = nothing visible once the tags are gone — Shopify often keeps `<p>&nbsp;</p>`.
 */
export function descriptionKind(d: string | null | undefined): "html" | "text" | "empty" {
  if (!d || !d.trim()) return "empty"
  const isHtml = /<\/?[a-z][a-z0-9]*(\s[^>]*)?\/?>/i.test(d)
  if (!isHtml) return "text"
  const visible = sanitizeHtml(d, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;|&#160;|\u00a0/g, "")
    .trim()
  return visible || /<img\s/i.test(d) ? "html" : "empty"
}

/** The description as plain text (SEO meta, structured data, the markdown copy): tags dropped, spaces collapsed. */
export function descriptionText(d: string | null | undefined): string {
  const kind = descriptionKind(d)
  if (kind === "empty") return ""
  if (kind === "text") return d!.trim()
  return sanitizeHtml(d!.replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, "$& "), { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;|&#160;|\u00a0/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
}
