/**
 * Linked products — which products to suggest. Pure (no imports), tested in __tests__/linked-products.test.ts.
 *
 * The owner picks them per product (the shop dashboard writes product.metadata):
 *   cs_upsells      product ids shown on the product page ("You may also like")
 *   cs_cross_sells  product ids shown in the cart ("Worth adding") for the products in it
 * When none are picked, the shop suggests other products from the same category instead.
 */
export const LINKED_MAX = 4
const PRODUCT_ID = /^prod_[A-Za-z0-9]{6,64}$/

type WithMeta = { id?: string | null; metadata?: Record<string, unknown> | null }

/** A product's picked ids under `key` (valid, no repeats, never itself). */
export function linkedIds(product: WithMeta | null | undefined, key: "cs_upsells" | "cs_cross_sells"): string[] {
  const raw = product?.metadata?.[key]
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  for (const x of raw) if (typeof x === "string" && PRODUCT_ID.test(x) && x !== product?.id && !out.includes(x)) out.push(x)
  return out
}

/** The cart's "Worth adding" ids: every cart product's picks, in cart order, without what is already in the cart. */
export function crossSellIds(cartProducts: WithMeta[]): string[] {
  const inCart = new Set(cartProducts.map((p) => p?.id).filter(Boolean) as string[])
  const out: string[] = []
  for (const p of cartProducts) for (const id of linkedIds(p, "cs_cross_sells")) if (!inCart.has(id) && !out.includes(id)) out.push(id)
  return out
}

/**
 * The products to show: the picked ones in the order picked (the store answers a list in its own order; a product
 * that is gone or not published is simply missing), else the fallback list; never one of `exclude`; at most `max`.
 */
export function pickLinked<T extends { id?: string | null }>(picked: string[], found: T[], fallback: T[], exclude: string[], max = LINKED_MAX): T[] {
  const skip = new Set(exclude)
  const byId = new Map(found.filter((p) => p?.id).map((p) => [p.id as string, p]))
  const chosen = picked.map((id) => byId.get(id)).filter((p): p is T => !!p && !skip.has(p.id as string))
  if (chosen.length) return chosen.slice(0, max)
  const seen = new Set<string>()
  const out: T[] = []
  for (const p of fallback) {
    const id = p?.id as string
    if (!id || skip.has(id) || seen.has(id)) continue
    seen.add(id)
    out.push(p)
    if (out.length >= max) break
  }
  return out
}
