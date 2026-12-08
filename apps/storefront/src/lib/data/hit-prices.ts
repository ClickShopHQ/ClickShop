"use server"

import { hitPriceOf, HitPriceInfo } from "@lib/util/hit-price"
import { listProducts } from "./products"

/**
 * Card prices for a page of search hits, for a region whose currency the search index does not carry (the index
 * holds EUR/USD only, so an ILS store's /store grid had no prices). One store API call per page of hits.
 */
export async function getHitPrices(
  productIds: string[],
  countryCode: string
): Promise<Record<string, HitPriceInfo>> {
  const ids = Array.from(new Set(productIds.filter((id) => /^prod_[A-Za-z0-9]+$/.test(id)))).slice(0, 100)
  if (!ids.length || !/^[a-z]{2}$/.test(countryCode)) return {}
  const {
    response: { products },
  } = await listProducts({
    countryCode,
    queryParams: { id: ids, limit: ids.length },
  })
  const out: Record<string, HitPriceInfo> = {}
  for (const p of products) {
    const info = hitPriceOf(p)
    if (p.id && info) out[p.id] = info
  }
  return out
}
