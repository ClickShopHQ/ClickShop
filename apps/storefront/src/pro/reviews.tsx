import { HttpTypes } from "@medusajs/types"
import type { StoreLang } from "@lib/i18n/types"

/** A product's reviews, as the product page gets them. Only `stats` is read outside this slot. */
export type ProductReviewsData = {
  stats: { count: number; average: number } | null
  [key: string]: unknown
}

/** First page of a product's reviews, or null = no reviews add-on (the page then shows no reviews block). */
export const loadProductReviews = async (
  _product: HttpTypes.StoreProduct
): Promise<ProductReviewsData | null> => null

/** Adds rating data to the product's JSON-LD. Returns it unchanged in the plain store. */
export const withReviewsJsonLd = <T extends Record<string, unknown>>(
  data: T,
  _reviews: ProductReviewsData | null
): T => data

/** The reviews block under the product. */
export async function ProductReviewsBlock(_props: {
  productId: string
  reviews: ProductReviewsData
  lang: StoreLang
}): Promise<React.ReactNode> {
  return null
}

/** Stars + count on a product card (server). */
export async function ProductCardRating(_props: { productId?: string }): Promise<React.ReactNode> {
  return null
}
