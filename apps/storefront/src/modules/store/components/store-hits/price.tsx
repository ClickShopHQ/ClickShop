"use client"

import { useEffect, useState } from "react"

import { indexedCurrency, isIndexedCurrency, priceAttribute } from "@lib/search-client"
import type { HitPriceInfo } from "@lib/util/hit-price"
import { convertToLocale } from "@lib/util/money"
import { Text, clx } from "@modules/common/components/ui"

/** The per-currency price fields a hit may carry, e.g. `min_price_eur`. */
export type HitPricing = Record<string, unknown>

type HitPriceProps = {
  hit: HitPricing
  currencyCode: string
  /** the card's price from /api/hit-prices, for a currency the search index does not carry */
  live?: HitPriceInfo | null
}

/**
 * Card prices for a page of hits when the region's currency is not in the search index (e.g. ILS): one
 * /api/hit-prices call per page. Null while loading, and always null for an indexed currency (no call at all).
 */
export function useHitPrices(productIds: string[], currencyCode: string, countryCode: string | undefined) {
  const enabled = !!countryCode && !isIndexedCurrency(currencyCode)
  const key = enabled ? Array.from(new Set(productIds.filter(Boolean))).sort().join(",") : ""
  const [state, setState] = useState<{ key: string; prices: Record<string, HitPriceInfo> } | null>(null)

  useEffect(() => {
    if (!key || !countryCode) return
    let alive = true
    const qs = new URLSearchParams({ country: countryCode })
    key.split(",").forEach((id) => qs.append("product_id", id))
    fetch(`/api/hit-prices?${qs}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d?.prices) setState({ key, prices: d.prices })
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [key, countryCode])

  return state && state.key === key ? state.prices : null
}

const amount = (value: unknown) => (typeof value === "number" ? value : null)

const HitPrice = ({ hit, currencyCode, live }: HitPriceProps) => {
  // a currency the index does not carry: never show the index's EUR/USD price, only the store's own
  const fromIndex = isIndexedCurrency(currencyCode)
  const currency_code = fromIndex ? indexedCurrency(currencyCode) : live?.currency_code || currencyCode
  const min_price = fromIndex ? amount(hit[priceAttribute("min_price", currencyCode)]) : amount(live?.min)
  const max_price = fromIndex ? amount(hit[priceAttribute("max_price", currencyCode)]) : amount(live?.max)
  const original_price = fromIndex
    ? amount(hit[priceAttribute("original_price", currencyCode)])
    : amount(live?.original)
  const on_sale = fromIndex ? hit[priceAttribute("on_sale", currencyCode)] === true : !!live?.on_sale

  if (min_price === null) {
    return null
  }

  const format = (value: number) =>
    convertToLocale({ amount: value, currency_code })

  const max = max_price ?? min_price
  const isRange = max > min_price

  return (
    <div className="flex items-center gap-x-2" data-testid="product-price">
      {!isRange && on_sale && original_price !== null && (
        <Text
          className="line-through text-ui-fg-muted"
          data-testid="original-price"
        >
          {format(original_price)}
        </Text>
      )}
      <Text
        className={clx("text-ui-fg-muted", {
          "text-ui-tag-red-text": on_sale,
        })}
        data-testid="price"
      >
        {isRange ? `${format(min_price)} - ${format(max)}` : format(min_price)}
      </Text>
    </div>
  )
}

export default HitPrice
