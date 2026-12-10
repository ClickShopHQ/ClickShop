/**
 * A variant's "compare-at" (was) price, kept in its metadata:
 *   metadata.compare_at_price_<currency>  — e.g. compare_at_price_usd: 39  (preferred)
 *   metadata.compare_at_price             — in the store's default currency
 * Amounts are in the currency's main unit, like Medusa's prices. It is shown only when it is above the price the
 * shopper pays now. Pure (no imports) so it is unit-tested with Node's runner: src/lib/util/__tests__.
 */
export function compareAtAmount(
  metadata: Record<string, unknown> | null | undefined,
  currencyCode: string | null | undefined,
  calculatedAmount: number | null | undefined
): number | null {
  if (!metadata || typeof metadata !== "object" || !currencyCode) return null
  if (typeof calculatedAmount !== "number" || !Number.isFinite(calculatedAmount)) return null
  const cur = currencyCode.toLowerCase()
  const own = metadata[`compare_at_price_${cur}`]
  // the bare key is in the default currency: use it only when no currency-specific value was written at all,
  // so a store that keeps per-currency values never shows a default-currency number under another currency
  const hasPerCurrency = Object.keys(metadata).some((k) => /^compare_at_price_[a-z]{3}$/.test(k))
  const raw = own !== undefined && own !== null && own !== "" ? own : hasPerCurrency ? null : metadata.compare_at_price
  if (raw === null || raw === undefined || raw === "") return null
  const n = Number(raw)
  if (!Number.isFinite(n) || n <= 0) return null
  return n > calculatedAmount ? n : null
}
