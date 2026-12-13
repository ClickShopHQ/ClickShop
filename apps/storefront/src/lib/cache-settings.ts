/**
 * The store's page-cache settings (ClickShop 2.4.1): on/off, cache time, query-string handling and exclusions —
 * the same controls a WordPress site has, for a Next.js store.
 *
 * Where they live: the store's own Medusa record, `store.metadata.clickshop_cache` (the hosting panel writes it
 * through the admin API; the backend serves it at GET /store/clickshop/cache). Nothing here is read at build time.
 *
 * What they mean (the storefront's only page cache is Next's own ISR cache):
 * - `enabled: false`        → every page is rendered fresh, for every visitor.
 * - `dev_mode: true`        → the same, for a while (the owner is working on the store), WITHOUT touching the
 *                             saved settings: turning it off returns to exactly what was set. It ends by itself at
 *                             `dev_mode_until` (epoch ms; the panel sets now + 3 h, like Cloudflare's development mode)
 *                             — no job turns it off: after that time it simply counts as off. No valid time = off.
 * - `ttl` (seconds)         → how long a cached page and its catalogue data are kept before Next renders them again.
 *                             Stale-while-revalidate: the first visitor after that still gets the old copy once.
 * - `query_mode: "never"`   → a request with a query string (?utm_source=…) is rendered fresh. "all" (default) =
 *                             the cached page is served whatever the query string.
 * - `rules`                 → a request is rendered fresh when its path starts with a `path` rule, it carries a
 *                             cookie named by a `cookie` rule, or a query parameter named by a `query` rule.
 * Cart, checkout, account and search pages are per-visitor and never cached, whatever this says.
 *
 * "Rendered fresh" is done in middleware.ts with Next's own cache bypass (draft mode's cookie, added to the REQUEST
 * only — no page in this template reads draftMode(), and the cookie is never sent back to the browser).
 *
 * This file is pure (no I/O), so the middleware (edge) and the server pages (node) share it, and tests run it alone.
 */

export type CacheRuleType = "path" | "cookie" | "query"
export type CacheRule = { type: CacheRuleType; value: string }
export type CacheSettings = {
  enabled: boolean
  dev_mode: boolean
  /** epoch ms; development mode counts only while now < this. null = not in development mode. */
  dev_mode_until: number | null
  ttl: number
  query_mode: "all" | "never"
  rules: CacheRule[]
}

/** Today's behaviour, and what a store gets when it has no settings or the backend cannot be reached. */
export const DEFAULT_TTL_SECONDS = 60
export const MIN_TTL_SECONDS = 10
/** One week; the pages' static `revalidate` ceiling is the same number (see the (main) pages). */
export const MAX_TTL_SECONDS = 604800
export const MAX_RULES = 50
export const MAX_RULE_LENGTH = 200

export const DEFAULT_CACHE_SETTINGS: CacheSettings = Object.freeze({
  enabled: true,
  dev_mode: false,
  dev_mode_until: null,
  ttl: DEFAULT_TTL_SECONDS,
  query_mode: "all",
  rules: [],
}) as CacheSettings

const RULE_TYPES: readonly CacheRuleType[] = ["path", "cookie", "query"]
// A cookie or query-parameter NAME (RFC 6265 token characters, without the separators).
const NAME_RE = /^[A-Za-z0-9!#$&'*+\-.^_`|~]{1,200}$/

/** Pure: whatever the store's metadata holds → valid settings. Anything unreadable falls back to the defaults. */
export function normalizeCacheSettings(raw: unknown): CacheSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...DEFAULT_CACHE_SETTINGS, rules: [] }
  const r = raw as Record<string, unknown>
  const ttlNum = typeof r.ttl === "number" ? r.ttl : typeof r.ttl === "string" ? Number(r.ttl) : NaN
  const ttl = Number.isFinite(ttlNum)
    ? Math.min(MAX_TTL_SECONDS, Math.max(MIN_TTL_SECONDS, Math.round(ttlNum)))
    : DEFAULT_TTL_SECONDS
  const rules: CacheRule[] = []
  const seen = new Set<string>()
  for (const x of Array.isArray(r.rules) ? r.rules : []) {
    if (rules.length >= MAX_RULES) break
    const rule = normalizeRule(x)
    if (!rule) continue
    const k = `${rule.type}\u0000${rule.value}`
    if (seen.has(k)) continue
    seen.add(k)
    rules.push(rule)
  }
  // development mode needs a real end time; one without (or a bad one) is not development mode
  const devOn = r.dev_mode === true && typeof r.dev_mode_until === "number" && Number.isFinite(r.dev_mode_until)
  return {
    enabled: r.enabled !== false,
    dev_mode: devOn,
    dev_mode_until: devOn ? (r.dev_mode_until as number) : null,
    ttl,
    query_mode: r.query_mode === "never" ? "never" : "all",
    rules,
  }
}

function normalizeRule(x: unknown): CacheRule | null {
  if (!x || typeof x !== "object") return null
  const { type, value } = x as Record<string, unknown>
  if (typeof type !== "string" || !RULE_TYPES.includes(type as CacheRuleType)) return null
  if (typeof value !== "string") return null
  const v = value.trim()
  if (!v || v.length > MAX_RULE_LENGTH || /[\x00-\x1f\x7f]/.test(v)) return null
  if (type === "path") {
    if (!v.startsWith("/")) return null
    return { type, value: v.toLowerCase() }
  }
  if (!NAME_RE.test(v)) return null
  return { type: type as CacheRuleType, value: v }
}

// Next's own client-navigation parameter: never a "query string" the owner means.
const INTERNAL_QUERY = new Set(["_rsc"])

export type CacheRequest = {
  /** The URL path as requested, e.g. "/il/products/shirt" or "/products/shirt". */
  pathname: string
  /** Query parameter names. */
  query: Iterable<string>
  /** Cookie names. */
  cookies: Iterable<string>
  /** The store's country codes, so a `path` rule written without one ("/products/sale") matches "/il/products/sale". */
  countryCode?: string
}

export type BypassReason = "off" | "dev" | "query" | "rule" | null

/** Pure: should this request skip the page cache, and why. null = serve from cache (today's behaviour). */
export function cacheBypassReason(s: CacheSettings, req: CacheRequest, now: number = Date.now()): BypassReason {
  if (!s.enabled) return "off"
  if (s.dev_mode && s.dev_mode_until !== null && now < s.dev_mode_until) return "dev"
  const query = Array.from(req.query).filter((k) => !INTERNAL_QUERY.has(k))
  if (s.query_mode === "never" && query.length > 0) return "query"
  if (!s.rules.length) return null
  const paths = sitePaths(req.pathname, req.countryCode)
  const cookies = new Set(req.cookies)
  const qset = new Set(query)
  for (const rule of s.rules) {
    if (rule.type === "path" && paths.some((p) => pathMatches(p, rule.value))) return "rule"
    if (rule.type === "cookie" && cookies.has(rule.value)) return "rule"
    if (rule.type === "query" && qset.has(rule.value)) return "rule"
  }
  return null
}

function sitePaths(pathname: string, countryCode?: string): string[] {
  let p = pathname || "/"
  try {
    p = decodeURIComponent(p)
  } catch {
    /* keep the raw path */
  }
  p = p.toLowerCase()
  const out = [p]
  const cc = (countryCode || "").toLowerCase()
  if (cc && (p === `/${cc}` || p.startsWith(`/${cc}/`))) out.push(p.slice(cc.length + 1) || "/")
  return out
}

/** "/sale" matches "/sale" and "/sale/x", not "/salesman". "/" matches everything. */
function pathMatches(path: string, rule: string): boolean {
  const r = rule.length > 1 ? rule.replace(/\/+$/, "") : rule
  if (r === "/") return true
  return path === r || path.startsWith(`${r}/`)
}

/** The cookie Next uses to skip its page cache for one request (draft mode). */
export const BYPASS_COOKIE = "__prerender_bypass"

/**
 * Pure: the request's Cookie header with Next's bypass cookie removed (a visitor never decides it) and, when
 * `bypassId` is given, set to that value. null = leave the header as it is.
 */
export function cookieHeaderWithBypass(header: string | null, bypassId: string | null): string | null {
  const parts = (header || "")
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean)
  const kept = parts.filter((p) => p.split("=")[0].trim() !== BYPASS_COOKIE)
  if (!bypassId) return kept.length === parts.length ? null : kept.join("; ")
  return [...kept, `${BYPASS_COOKIE}=${bypassId}`].join("; ")
}
