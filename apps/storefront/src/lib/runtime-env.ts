/**
 * ClickPress runtime config.
 *
 * The storefront is built ONCE into the store-template artifact and then started for many stores, so nothing
 * store-specific may be baked in at build time. Next inlines every literal `process.env.NEXT_PUBLIC_*` (and, in
 * the browser bundle, every literal `process.env.*`), so values are read here through a VARIABLE key, at
 * request/module-load time on the server.
 *
 * In the browser the only values that exist are the ones the root layout injects into `window.__STORE__`
 * (see `StoreRuntimeScript`) — the publishable key and the store name. The Medusa API is always reached at the
 * SAME ORIGIN in the browser: LiteSpeed on the VM proxies /store, /auth, /admin … to the Medusa process.
 */

import { storeSettings } from "@lib/store-settings"

export type BrowserStoreConfig = {
  publishableKey: string
  storeName: string
  defaultRegion: string
}

declare global {
  interface Window {
    __STORE__?: BrowserStoreConfig
  }
}

const isBrowser = () => typeof window !== "undefined"

/** Server-side env read that the bundler cannot inline. */
export const serverEnv = (key: string): string | undefined => {
  if (isBrowser()) return undefined
  const env = process.env as Record<string, string | undefined>
  const v = env[key]
  return v === "" ? undefined : v
}

/** Where server code reaches Medusa (loopback on the VM); the browser uses its own origin. */
export const medusaBaseUrl = (): string => {
  if (isBrowser()) return window.location.origin
  return (serverEnv("MEDUSA_INTERNAL_URL") || "http://localhost:9000").replace(/\/$/, "")
}

export const publishableKey = (): string | undefined => {
  if (isBrowser()) return window.__STORE__?.publishableKey
  return serverEnv("MEDUSA_PUBLISHABLE_KEY")
}

export const storeBaseUrl = (): string | undefined =>
  serverEnv("STORE_BASE_URL")?.replace(/\/$/, "")

export const defaultRegion = (): string => {
  if (isBrowser()) return (window.__STORE__?.defaultRegion || "il").toLowerCase()
  return (serverEnv("STORE_DEFAULT_REGION") || "il").toLowerCase()
}

/** The store's name: the runtime setting a hosting add-on may load (lib/store-settings.ts), else STORE_NAME. */
export const storeName = (): string => {
  if (isBrowser()) return window.__STORE__?.storeName || "Store"
  return storeSettings().name || serverEnv("STORE_NAME") || "Store"
}

/** STORE_NOINDEX=1 while the store lives on a temporary domain (same idea as WP's "discourage search engines"). */
export const noIndex = (): boolean => serverEnv("STORE_NOINDEX") === "1"

export const browserConfig = (): BrowserStoreConfig => ({
  publishableKey: publishableKey() || "",
  storeName: storeName(),
  defaultRegion: defaultRegion(),
})
