/**
 * Digital products: Medusa marks a cart line `requires_shipping: false` when its product has no shipping profile and
 * its stock items need no shipping (the shop dashboard's "digital product" switch does both). A cart of only such
 * lines needs no delivery step: checkout goes from the address straight to payment, and Medusa completes it with no
 * shipping method. Pure (no imports), tested in __tests__/needs-shipping.test.ts.
 */
type CartLike = { items?: { requires_shipping?: boolean | null }[] | null; shipping_methods?: unknown[] | null } | null | undefined

/** Does any line need delivering? (A line that does not say is counted as needing it.) */
export function cartNeedsShipping(cart: CartLike): boolean {
  const items = cart?.items || []
  return !items.length || items.some((i) => i?.requires_shipping !== false)
}

/** The delivery step is done: a method chosen, or nothing to deliver. */
export function shippingDone(cart: CartLike): boolean {
  return !cartNeedsShipping(cart) || (cart?.shipping_methods?.length ?? 0) > 0
}
