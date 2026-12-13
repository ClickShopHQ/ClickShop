import "server-only"
import { headers } from "next/headers"

import { defaultRegion, storeBaseUrl, storeName } from "@lib/runtime-env"

// Read at module load on the SERVER at runtime (the artifact is built once for every store).
// Frozen at the first import: kept for older design overlays only — new code calls `storeName()`, which follows the
// store's runtime setting (lib/store-settings.ts).
export const STORE_NAME = storeName()

export const DEFAULT_COUNTRY_CODE = defaultRegion()

const configuredUrl = () => storeBaseUrl()

const originFromHeaders = (get: (name: string) => string | null) => {
  const host = (get("x-forwarded-host") ?? get("host"))?.split(",")[0].trim()
  if (!host) {
    return undefined
  }
  const proto = get("x-forwarded-proto")?.split(",")[0].trim() || "https"
  return `${proto}://${host}`
}

export const getRequestOrigin = (request: Request): string =>
  configuredUrl() ||
  originFromHeaders((name) => request.headers.get(name)) ||
  new URL(request.url).origin

/** Origin for absolute URLs in server components (canonical, JSON-LD, OpenGraph). */
export const getSiteOrigin = async (): Promise<string> => {
  const configured = configuredUrl()
  if (configured) {
    return configured
  }
  const requestHeaders = await headers()
  return originFromHeaders((name) => requestHeaders.get(name)) || "http://localhost:8000"
}

export const listCountryCodes = (
  regions: { countries?: { iso_2?: string | null }[] | null }[]
): string[] =>
  regions.flatMap((region) =>
    (region.countries ?? [])
      .map((country) => country.iso_2?.toLowerCase())
      .filter((code): code is string => Boolean(code))
  )

export const getDefaultCountryCode = (
  regions: { countries?: { iso_2?: string | null }[] | null }[]
) => {
  const codes = listCountryCodes(regions)
  return codes.includes(DEFAULT_COUNTRY_CODE) ? DEFAULT_COUNTRY_CODE : codes[0]
}
