"use client"

import type { HttpTypes } from "@medusajs/types"

/** Extra inputs at the end of the checkout address step, sent with it (see `proCartMetadata`). Nothing in the plain store. */
export function ProAddressFields(_props: { cart: HttpTypes.StoreCart | null }): React.ReactNode {
  return null
}

/**
 * Extra content under the selected delivery option (e.g. a carrier's pickup-point picker). Nothing in the plain store.
 * `proShippingReady` decides whether "Continue to payment" may be pressed for that option (always in the plain store).
 */
export function ProShippingOptionExtra(_props: { cart: HttpTypes.StoreCart; option: HttpTypes.StoreCartShippingOption | null }): React.ReactNode {
  return null
}

export function proShippingReady(_cart: HttpTypes.StoreCart, _option: HttpTypes.StoreCartShippingOption | null): boolean {
  return true
}
