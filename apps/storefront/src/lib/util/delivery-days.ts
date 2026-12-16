/**
 * A shipping option's delivery time, as the store owner set it: `metadata.cs_days` = { min, max } business days
 * (whole numbers, 0–90, min ≤ max). Returns "2–4" / "3", or null when the option has none (or a bad value).
 * The store API sends metadata only when asked (`fields=+metadata`, lib/data/fulfillment.ts).
 */
export function deliveryDays(option: object | null | undefined): string | null {
  const meta = (option as { metadata?: Record<string, unknown> | null } | null | undefined)?.metadata
  const d = meta?.cs_days as { min?: unknown; max?: unknown } | null | undefined
  const min = Number(d?.min)
  const max = Number(d?.max)
  if (!d || !Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max < min || max > 90) return null
  return min === max ? String(min) : `${min}–${max}`
}

/** The line under an option's name: "2–4 business days" / "1 business day", or null. */
export function deliveryDaysText(option: object | null | undefined, t: { businessDays: string; oneBusinessDay: string }): string | null {
  const d = deliveryDays(option)
  return d === null ? null : d === "1" ? t.oneBusinessDay : t.businessDays.replace("{days}", d)
}
