import { HttpTypes } from "@medusajs/types"

/** One listing card's price, in the region's own currency (same shape the search index gives for EUR/USD). */
export type HitPriceInfo = {
  min: number
  max: number
  /** the cheapest variant's price before a sale price list */
  original: number | null
  on_sale: boolean
  currency_code: string
}

type PricedVariant = HttpTypes.StoreProductVariant & {
  calculated_price?: {
    calculated_amount?: number | null
    original_amount?: number | null
    currency_code?: string | null
    calculated_price?: { price_list_type?: string | null } | null
  } | null
}

/** Pure: a priced product → its card price (null when no variant has a price in this region). */
export function hitPriceOf(product: HttpTypes.StoreProduct): HitPriceInfo | null {
  const priced = ((product.variants || []) as PricedVariant[])
    .map((v) => v.calculated_price)
    .filter(
      (c): c is NonNullable<PricedVariant["calculated_price"]> =>
        !!c && typeof c.calculated_amount === "number"
    )
  if (!priced.length) return null
  const cheapest = priced.reduce((a, b) =>
    (b.calculated_amount as number) < (a.calculated_amount as number) ? b : a
  )
  const amounts = priced.map((c) => c.calculated_amount as number)
  const original =
    typeof cheapest.original_amount === "number" ? cheapest.original_amount : null
  return {
    min: Math.min(...amounts),
    max: Math.max(...amounts),
    original,
    on_sale:
      cheapest.calculated_price?.price_list_type === "sale" &&
      original !== null &&
      original > (cheapest.calculated_amount as number),
    currency_code: String(cheapest.currency_code || ""),
  }
}
