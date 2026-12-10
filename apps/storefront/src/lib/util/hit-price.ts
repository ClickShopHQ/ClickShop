import { HttpTypes } from "@medusajs/types"
import { compareAtAmount } from "./compare-at"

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
  const priced = ((product.variants || []) as PricedVariant[]).filter(
    (v) => !!v.calculated_price && typeof v.calculated_price.calculated_amount === "number"
  )
  if (!priced.length) return null
  const cheapestVariant = priced.reduce((a, b) =>
    (b.calculated_price!.calculated_amount as number) < (a.calculated_price!.calculated_amount as number) ? b : a
  )
  const cheapest = cheapestVariant.calculated_price!
  const now = cheapest.calculated_amount as number
  const amounts = priced.map((v) => v.calculated_price!.calculated_amount as number)
  const original =
    typeof cheapest.original_amount === "number" ? cheapest.original_amount : null
  const sale =
    cheapest.calculated_price?.price_list_type === "sale" && original !== null && original > now
  // no sale price list: a compare-at ("was") price in the variant's metadata is shown the same way
  const was = sale
    ? null
    : compareAtAmount(cheapestVariant.metadata as Record<string, unknown> | null | undefined, cheapest.currency_code, now)
  return {
    min: Math.min(...amounts),
    max: Math.max(...amounts),
    original: was ?? original,
    on_sale: sale || was !== null,
    currency_code: String(cheapest.currency_code || ""),
  }
}
