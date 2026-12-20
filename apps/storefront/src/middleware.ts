import { HttpTypes } from "@medusajs/types"
import { NextRequest, NextResponse } from "next/server"

import { isAbsoluteUrl, matchContentRedirect, matchShopifyPath } from "@lib/content-redirects"
import { defaultRegion, medusaBaseUrl, publishableKey, serverEnv } from "@lib/runtime-env"
import { proMiddleware } from "@pro/middleware"
import { cacheBypassReason, cookieHeaderWithBypass } from "@lib/cache-settings"
import { CACHE_SETTINGS_PATH, cacheSettingsLoader, rawFromResponse } from "@lib/cache-settings-loader"

/**
 * An INTERNAL rewrite target: the same request with another pathname (query kept).   (D6 in the contract)
 *
 * Next treats a middleware rewrite as internal only when its origin equals the router's "init URL"; any other
 * origin is an EXTERNAL rewrite that Next proxies with fetch. Behind the VM's LiteSpeed (X-Forwarded-Proto: https,
 * process on plain HTTP 127.0.0.1) stock Next 16.3.8 built the init URL as https://127.0.0.1:<port> while NextURL
 * (and so every rewrite target, which Next's adapter re-parses through NextURL) says https://localhost:<port> —
 * they never matched and "/" was proxied to itself over TLS (EPROTO → 500).
 *
 * Fixed in Next itself, not here: patches/next@16.3.8.patch makes the router build its init URL with "localhost"
 * for a loopback bind host, exactly as NextURL does. With that, this plain clone is internal. (Building the target
 * on 127.0.0.1 cannot work: the adapter normalises it back to localhost, and its opt-out env switch is compiled
 * out of the middleware bundle.)
 */
const withPath = (request: NextRequest, pathname: string) => {
  const u = request.nextUrl.clone()
  u.pathname = pathname
  return u
}

// Runtime config (ClickPress) — read per request, never inlined at build time.
const BACKEND_URL = medusaBaseUrl()
const PUBLISHABLE_API_KEY = publishableKey()
const DEFAULT_REGION = defaultRegion()

// ClickPress: 5 minutes, not an hour — a store's regions change (a move from Shopify replaces the template's
// Israel region with the shop's own market), and a stale map sends shoppers to a country that no longer exists.
const REGION_MAP_TTL_MS = 5 * 60 * 1000

const regionMapCache = {
  regionMap: new Map<string, HttpTypes.StoreRegion>(),
  regionMapUpdated: Date.now(),
}

/**
 * The store's page-cache settings (src/lib/cache-settings.ts), 30 s in memory; fails open to today's behaviour.
 */
const getCacheSettings = cacheSettingsLoader(async () => {
  const response = await fetch(`${BACKEND_URL}${CACHE_SETTINGS_PATH}`, {
    headers: { "x-publishable-api-key": PUBLISHABLE_API_KEY || "" },
    cache: "no-store",
    signal: AbortSignal.timeout(3000),
  })
  return rawFromResponse(response.status, await response.json().catch(() => null))
})

/**
 * The request changes for the page cache: when the settings say this request skips the cache, Next's own bypass
 * cookie (draft mode; the value is this build's secret preview id, which Next hands the middleware) is added to the
 * REQUEST — never to the response. A bypass cookie the visitor sent is always dropped, so only this decides.
 * No page in the template reads draftMode(), so the only effect is a fresh render with `private, no-store`.
 */
async function pageCacheRequest(
  request: NextRequest,
  country: string
): Promise<{ init?: { request: { headers: Headers } }; bypass: boolean }> {
  const settings = await getCacheSettings()
  const reason = cacheBypassReason(settings, {
    pathname: request.nextUrl.pathname,
    query: request.nextUrl.searchParams.keys(),
    cookies: request.cookies.getAll().map((c) => c.name),
    countryCode: country,
  })
  const bypassId = reason ? serverEnv("__NEXT_PREVIEW_MODE_ID") || null : null
  const cookie = cookieHeaderWithBypass(request.headers.get("cookie"), bypassId)
  if (cookie === null) return { bypass: false }
  const headers = new Headers(request.headers)
  if (cookie) headers.set("cookie", cookie)
  else headers.delete("cookie")
  return { init: { request: { headers } }, bypass: !!bypassId }
}

/**
 * The request with any `__prerender_bypass` cookie the visitor sent removed, plus the init that forwards exactly
 * those headers (Next forwards the ORIGINAL headers unless told otherwise). Nothing to remove → the request as is.
 */
function withoutVisitorBypass(request: NextRequest): { request: NextRequest; init?: { request: { headers: Headers } } } {
  const cookie = cookieHeaderWithBypass(request.headers.get("cookie"), null)
  if (cookie === null) return { request }
  const headers = new Headers(request.headers)
  if (cookie) headers.set("cookie", cookie)
  else headers.delete("cookie")
  return { request: new NextRequest(request, { headers }), init: { request: { headers } } }
}

async function getRegionMap(cacheId: string) {
  const { regionMap, regionMapUpdated } = regionMapCache

  if (!BACKEND_URL) {
    throw new Error(
      "Middleware.ts: Error fetching regions. Did you set up regions in your Medusa Admin and define a MEDUSA_INTERNAL_URL environment variable."
    )
  }

  if (
    !regionMap.keys().next().value ||
    regionMapUpdated < Date.now() - REGION_MAP_TTL_MS
  ) {
    // Fetch regions from Medusa. We can't use the JS client here because middleware is running on Edge and the client needs a Node environment.
    const response = await fetch(`${BACKEND_URL}/store/regions`, {
      method: "GET",
      headers: {
        "x-publishable-api-key": PUBLISHABLE_API_KEY!,
      },
      next: {
        revalidate: REGION_MAP_TTL_MS / 1000,
        tags: [`regions-${cacheId}`],
      },
      cache: "force-cache",
    })

    if (!response.ok) {
      throw new Error(`Backend returned ${response.status}`)
    }

    const json = await response.json()

    const { regions } = json

    if (!regions?.length) {
      return new Map<string, HttpTypes.StoreRegion>()
    }

    // Create a map of country codes to regions. ClickPress: a FRESH map, so a removed country goes away too.
    const fresh = new Map<string, HttpTypes.StoreRegion>()
    regions.forEach((region: HttpTypes.StoreRegion) => {
      region.countries?.forEach((c) => {
        fresh.set(c.iso_2 ?? "", region)
      })
    })
    regionMapCache.regionMap = fresh

    regionMapCache.regionMapUpdated = Date.now()
  }

  return regionMapCache.regionMap
}

/**
 * Resolves the country code from the URL, falling back to the store default.
 * Not IP-based, so crawlers and AI agents get a stable redirect.
 */
async function getCountryCode(
  request: NextRequest,
  regionMap: Map<string, HttpTypes.StoreRegion | number>
) {
  let countryCode

  const urlCountryCode = request.nextUrl.pathname.split("/")[1]?.toLowerCase()

  if (urlCountryCode && regionMap.has(urlCountryCode)) {
    countryCode = urlCountryCode
  } else if (regionMap.has(DEFAULT_REGION)) {
    countryCode = DEFAULT_REGION
  } else if (regionMap.keys().next().value) {
    countryCode = regionMap.keys().next().value
  }

  return countryCode
}

// ClickPress: the public origin is STORE_BASE_URL — nextUrl.origin is the loopback listener behind LiteSpeed.
const publicOrigin = (request: NextRequest) =>
  (serverEnv("STORE_BASE_URL") || request.nextUrl.origin).replace(/\/$/, "")

/**
 * The 301 target for an old URL, or null. `from` paths carry no country code: a path that has one is matched
 * without it (redirects.json only — "/<cc>/products/x" is already a real route); a path without one is matched
 * against redirects.json, then the built-in Shopify shapes (matchShopifyPath).
 */
function resolveRedirect(request: NextRequest, country: string, urlHasCountry: boolean): string | null {
  const pathname = request.nextUrl.pathname
  if (pathname === "/") return null
  const sitePath = urlHasCountry ? pathname.slice(country.length + 1) || "/" : pathname
  if (sitePath === "/") return null
  const target =
    matchContentRedirect(sitePath) ?? (urlHasCountry ? null : matchShopifyPath(sitePath))
  if (!target) return null
  const query = request.nextUrl.search || ""
  if (isAbsoluteUrl(target)) return target
  const to = target.startsWith("/") ? target : `/${target}`
  const localized = to === "/" ? `/${country}` : `/${country}${to}`
  // Never redirect a URL to itself (a redirect whose target is its own source).
  const same = (a: string) => a.replace(/\/+$/, "").toLowerCase()
  if (same(decodeSafe(localized)) === same(decodeSafe(pathname))) return null
  return `${publicOrigin(request)}${localized}${to.includes("?") ? "" : query}`
}

const decodeSafe = (p: string) => {
  try {
    return decodeURIComponent(p)
  } catch {
    return p
  }
}

/**
 * Middleware to handle region selection and onboarding status.
 */
export async function middleware(incoming: NextRequest) {
  // A visitor never decides the page-cache bypass: Next's draft cookie they sent is dropped on EVERY branch below
  // (static files, the pro pages, the shop's pages), not only where the settings are read.
  const clean = withoutVisitorBypass(incoming)
  const request = clean.request

  // Extension point (src/pro/middleware.ts): requests outside the shop's country routing. The plain store has none.
  // First, before the file check below: an add-on may serve paths that look like files too.
  const pro = await proMiddleware(request)
  if (pro) return pro

  if (request.nextUrl.pathname.includes(".")) {
    return NextResponse.next(clean.init)
  }

  const cacheIdCookie = request.cookies.get("_medusa_cache_id")
  const cacheId = cacheIdCookie?.value || crypto.randomUUID()

  const regionMap = await getRegionMap(cacheId)
  const countryCode = await getCountryCode(request, regionMap)

  // if the country code is available, use it, otherwise use the default region
  const country = countryCode || DEFAULT_REGION
  const firstPathSegment = request.nextUrl.pathname.split("/")[1]?.toLowerCase()
  const urlHasCountry = firstPathSegment === country.toLowerCase()

  // ClickPress: old-URL redirects (src/content/redirects.json, then Shopify URL shapes) — permanent, so search
  // engines move a migrated store's ranking to the new URLs. Runs before the country-code handling below.
  const contentRedirect = resolveRedirect(request, country, urlHasCountry)
  if (contentRedirect) {
    return NextResponse.redirect(contentRedirect, 301)
  }

  // Serve the default region at "/" instead of redirecting, so agents and
  // crawlers get the storefront content directly from the root URL.
  if (urlHasCountry || request.nextUrl.pathname === "/") {
    const cache = await pageCacheRequest(request, country)
    const init = cache.init ?? clean.init
    const response = urlHasCountry
      ? NextResponse.next(init)
      : // ClickPress (D6): must stay an INTERNAL rewrite — see withPath() and patches/next@16.3.8.patch.
        NextResponse.rewrite(withPath(request, `/${country}`), init)
    // What the hosting panel's cache check reads: "bypass" = rendered fresh for this request, "cache" = may be cached.
    response.headers.set("x-clickshop-cache", cache.bypass ? "bypass" : "cache")
    if (!cacheIdCookie) {
      response.cookies.set("_medusa_cache_id", cacheId, {
        maxAge: 60 * 60 * 24,
      })
    }
    return response
  }

  // if the url doesn't have the country, redirect to it
  const redirectPath =
    request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname
  const queryString = request.nextUrl.search || ""
  const origin = publicOrigin(request)
  const redirectUrl = `${origin}/${country}${redirectPath}${queryString}`

  return NextResponse.redirect(redirectUrl, 307)
}

export const config = {
  matcher: [
    "/((?!api|ucp|buy|oauth/|feeds/|_next/static|_next/image|favicon.ico|images|assets|png|svg|jpg|jpeg|gif|webp).*)",
  ],
}
