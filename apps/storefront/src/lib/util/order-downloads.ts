/**
 * Download links for an order's digital products, as a store add-on reports them
 * ([{ title, url, expires_at, max_downloads }]). Pure (no imports), tested in __tests__/order-downloads.test.ts.
 * Only an https (or local http) link to the store's own /hooks/digital/<token> page is kept — never a script URL or
 * another site.
 */
export type OrderDownload = { title: string; url: string; expiresAt: string; max: number }

export function orderDownloads(list: unknown): OrderDownload[] {
  if (!Array.isArray(list)) return []
  const out: OrderDownload[] = []
  for (const d of list) {
    if (!d || typeof d !== "object") continue
    const r = d as Record<string, unknown>
    let u: URL
    try {
      u = new URL(String(r.url ?? ""))
    } catch {
      continue
    }
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1"
    if (!(u.protocol === "https:" || (u.protocol === "http:" && local))) continue
    if (!/^\/hooks\/digital\/[A-Za-z0-9_-]{43}$/.test(u.pathname)) continue
    const exp = typeof r.expires_at === "string" && Number.isFinite(Date.parse(r.expires_at)) ? r.expires_at : ""
    out.push({ title: String(r.title ?? "").slice(0, 200), url: u.toString(), expiresAt: exp, max: Math.max(1, Number(r.max_downloads) || 5) })
  }
  return out
}
