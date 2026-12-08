// Edge-safe (used by src/middleware.ts): no fs, no server-only — redirects.json is bundled by a static import.
import redirectsJson from "../content/redirects.json"

export type Redirect = { from: string; to: string }

export function getRedirects(): Redirect[] {
  return Array.isArray(redirectsJson)
    ? (redirectsJson as Redirect[]).filter(
        (r) => r && typeof r.from === "string" && typeof r.to === "string" && r.from && r.to
      )
    : []
}

const decode = (p: string) => {
  try {
    return decodeURIComponent(p)
  } catch {
    return p
  }
}

/** Compare form: decoded, lower-case, no trailing slash (except "/"). */
const normalize = (p: string) => {
  let s = decode(p.split("?")[0].split("#")[0]).toLowerCase()
  if (!s.startsWith("/")) s = `/${s}`
  while (s.length > 1 && s.endsWith("/")) s = s.slice(0, -1)
  return s
}

let table: Map<string, string> | null = null
const redirectTable = () => {
  if (!table) {
    table = new Map()
    for (const r of getRedirects()) {
      const key = normalize(r.from)
      if (!table.has(key)) table.set(key, r.to)
    }
  }
  return table
}

/** The redirects.json target for a site path WITHOUT country code, or null. */
export function matchContentRedirect(pathname: string): string | null {
  return redirectTable().get(normalize(pathname)) ?? null
}

/**
 * Old Shopify URL shapes (site path without country code) → the same thing on this store, or null.
 *   /collections/all                      → /store
 *   /collections/<c>/products/<p>         → /products/<p>
 *   /products/<p>, /collections/<c>, /pages/<h>, /blogs/<b>, /blogs/<b>/<a>  → unchanged (gets the country code)
 */
export function matchShopifyPath(pathname: string): string | null {
  const parts = pathname.split("/").filter(Boolean)
  const [kind, a, b, c] = parts
  if (!kind || !a) return null
  switch (kind.toLowerCase()) {
    case "collections":
      if (parts.length === 2) return a.toLowerCase() === "all" ? "/store" : `/collections/${a}`
      if (parts.length === 4 && b.toLowerCase() === "products") return `/products/${c}`
      return null
    case "products":
    case "pages":
      return parts.length === 2 ? `/${kind.toLowerCase()}/${a}` : null
    case "blogs":
      return parts.length <= 3 ? `/blogs/${parts.slice(1).join("/")}` : null
    default:
      return null
  }
}

export const isAbsoluteUrl = (url: string) => /^[a-z][a-z0-9+.-]*:\/\//i.test(url) || url.startsWith("//")
