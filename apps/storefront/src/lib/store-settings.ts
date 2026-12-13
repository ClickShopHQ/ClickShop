/**
 * Store settings that can change while the store runs (no rebuild): its language, its name, its logo.
 *
 * The plain store has none of these at runtime — the language comes from `src/content/locale.json` and the name
 * from `STORE_NAME`. A hosting add-on (the `src/pro/store-settings.ts` slot) may load newer values on every
 * render of the root layout and put them here; `getStoreLang()` and `storeName()` prefer them.
 *
 * Kept on `globalThis` under a registered symbol, not in a module variable: Next bundles server code in several
 * layers (pages, server actions, route handlers), each with its own copy of a module, but one process has one
 * `globalThis`. A design overlay may read the same symbol without importing this file.
 * Server only in effect: the browser never sets it, so there it is always empty.
 */
export type StoreSettingsLang = "he" | "en"

export type StoreSettings = {
  lang?: StoreSettingsLang | null
  name?: string | null
  /** a same-origin path (`/static/…`) or an https URL */
  logo?: string | null
  /** shown to shoppers (the contact page) */
  contact?: { email: string | null; phone: string | null }
}

export const STORE_SETTINGS_KEY = Symbol.for("clickshop.storeSettings")

export const storeSettings = (): StoreSettings => {
  const v = (globalThis as Record<symbol, unknown>)[STORE_SETTINGS_KEY]
  return v && typeof v === "object" ? (v as StoreSettings) : {}
}

/** Replace the runtime settings (call with what the store says now; missing fields fall back to the defaults). */
export const setStoreSettings = (s: StoreSettings): void => {
  ;(globalThis as Record<symbol, unknown>)[STORE_SETTINGS_KEY] = cleanStoreSettings(s)
}

/** Only values the storefront can use safely: he/en, a short name, a logo on this site or https. */
export function cleanStoreSettings(s: unknown): StoreSettings {
  const o = s && typeof s === "object" ? (s as Record<string, unknown>) : {}
  const lang = o.lang === "he" || o.lang === "en" ? o.lang : null
  const name = typeof o.name === "string" && o.name.trim() ? o.name.trim().slice(0, 120) : null
  const logo = typeof o.logo === "string" && safeLogo(o.logo) ? o.logo : null
  const c = o.contact && typeof o.contact === "object" ? (o.contact as Record<string, unknown>) : {}
  const email = typeof c.email === "string" && /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[^\s@<>"]{2,}$/.test(c.email) ? c.email : null
  const phone = typeof c.phone === "string" && /^\+?[0-9 ()\-]{6,24}$/.test(c.phone) ? c.phone : null
  return { lang, name, logo, contact: { email, phone } }
}

export function safeLogo(v: string): boolean {
  if (v.length > 500 || /[\s"'<>\\]/.test(v)) return false
  if (v.startsWith("/") && !v.startsWith("//")) return true
  return /^https:\/\/[^/]+\//i.test(v)
}
