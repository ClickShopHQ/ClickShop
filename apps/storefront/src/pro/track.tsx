"use client"

/** A shop event (e.g. for an analytics or marketing tool). The plain store sends them nowhere. */
export type ShopItem = { id: string; title?: string; variant_id?: string; quantity?: number; price?: number }
export type ShopEvent =
  | { type: "view_item"; item: ShopItem; currency: string; url?: string }
  | { type: "add_to_cart"; item: ShopItem; currency: string }
  | { type: "begin_checkout"; items: ShopItem[]; value: number; currency: string; cart_id?: string }
  | { type: "purchase"; order_id: string; items: ShopItem[]; value: number; currency: string }

/** Called in the browser when it happens (add to cart). */
export function trackShopEvent(_event: ShopEvent): void {}

/** Rendered on a page whose visit is the event (product page, checkout, order confirmation). */
export function ProTrackEvent(_props: { event: ShopEvent }): React.ReactNode {
  return null
}
