import "server-only"

import { HttpTypes } from "@medusajs/types"
import { listProducts } from "@lib/data/products"
import { crossSellIds, linkedIds, LINKED_MAX, pickLinked } from "@lib/util/linked-products"

/**
 * Linked products for the product page ("You may also like") and the cart ("Worth adding") — the owner's picks
 * (product.metadata.cs_upsells / cs_cross_sells), else other products from the same category. Rules in
 * lib/util/linked-products.ts. Every read goes through listProducts (region prices, the shop's cache time), and a
 * failure is an empty list: a suggestion block must never break the page.
 */
type P = HttpTypes.StoreProduct

/** The products' metadata + categories (a product page / cart line does not always carry them). */
async function withCategories(ids: string[], countryCode: string): Promise<(P & { categories?: { id: string }[] | null })[]> {
  if (!ids.length) return []
  return listProducts({ countryCode, queryParams: { id: ids, fields: "id,metadata,*categories", limit: ids.length } as any })
    .then(({ response }) => response.products as any)
    .catch(() => [])
}

async function byIds(ids: string[], countryCode: string): Promise<P[]> {
  if (!ids.length) return []
  return listProducts({ countryCode, queryParams: { id: ids, limit: ids.length } as any })
    .then(({ response }) => response.products)
    .catch(() => [])
}

async function inCategories(categoryIds: string[], countryCode: string, limit: number): Promise<P[]> {
  if (!categoryIds.length) return []
  return listProducts({ countryCode, queryParams: { category_id: categoryIds, limit } as any })
    .then(({ response }) => response.products)
    .catch(() => [])
}

export async function upsellProducts(product: P, countryCode: string, max = LINKED_MAX): Promise<P[]> {
  let picked = linkedIds(product, "cs_upsells")
  let cats: string[] = []
  if (!picked.length || !product.metadata) {
    const [me] = await withCategories([product.id], countryCode)
    if (!picked.length) picked = linkedIds(me, "cs_upsells")
    cats = (me?.categories || []).map((c) => c.id).filter(Boolean)
  }
  const found = await byIds(picked, countryCode)
  const chosen = pickLinked(picked, found, [], [product.id], max)
  if (chosen.length) return chosen
  return pickLinked([], [], await inCategories(cats, countryCode, max + 1), [product.id], max)
}

export async function crossSellProducts(cart: HttpTypes.StoreCart | null, countryCode: string, max = LINKED_MAX): Promise<P[]> {
  const inCart = Array.from(new Set((cart?.items || []).map((i) => i.product_id).filter((x): x is string => !!x)))
  if (!inCart.length) return []
  const meta = await withCategories(inCart, countryCode)
  const order = new Map(inCart.map((id, i) => [id, i]))
  meta.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
  const picked = crossSellIds(meta)
  const found = await byIds(picked, countryCode)
  const chosen = pickLinked(picked, found, [], inCart, max)
  if (chosen.length) return chosen
  const cats = Array.from(new Set(meta.flatMap((p) => (p.categories || []).map((c) => c.id)).filter(Boolean)))
  return pickLinked([], [], await inCategories(cats, countryCode, max + inCart.length), inCart, max)
}
