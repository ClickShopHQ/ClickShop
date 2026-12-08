import type { StoreLang } from "./types"

/** The Intl locale for a store language (dates). Money keeps its own locale (`lib/util/money.ts`). */
export const intlLocale = (lang: StoreLang): string => (lang === "he" ? "he-IL" : "en-US")

/** An order/created date: "Mon Dec 07 2026" in English as before (`toDateString`), "7 בדצמבר 2026" in Hebrew. */
export const formatShopDate = (value: string | Date, lang: StoreLang): string => {
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return lang === "en"
    ? d.toDateString()
    : d.toLocaleDateString(intlLocale(lang), { day: "numeric", month: "long", year: "numeric" })
}
