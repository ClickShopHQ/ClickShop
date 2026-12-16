import { HttpTypes } from "@medusajs/types"
import { compareAtAmount } from "./compare-at"
import { getPercentageDiff } from "./get-percentage-diff"
import { convertToLocale } from "./money"

type VariantWithPrice = HttpTypes.StoreProductVariant & {
  calculated_price?: {
    calculated_amount: number
    original_amount: number
    currency_code: string
    calculated_price: {
      price_list_type: string
    }
  }
}

export const getPricesForVariant = (variant: VariantWithPrice) => {
  if (!variant?.calculated_price?.calculated_amount) {
    return null
  }

  // No sale price list, but a compare-at ("was") price in the variant's metadata: show it as the original
  // price, the same way a sale is shown.
  if (variant.calculated_price.calculated_price?.price_list_type !== "sale") {
    const was = compareAtAmount(
      variant.metadata as Record<string, unknown> | null | undefined,
      variant.calculated_price.currency_code,
      variant.calculated_price.calculated_amount
    )
    if (was !== null) {
      return {
        calculated_price_number: variant.calculated_price.calculated_amount,
        calculated_price: convertToLocale({
          amount: variant.calculated_price.calculated_amount,
          currency_code: variant.calculated_price.currency_code,
        }),
        original_price_number: was,
        original_price: convertToLocale({
          amount: was,
          currency_code: variant.calculated_price.currency_code,
        }),
        currency_code: variant.calculated_price.currency_code,
        price_type: "sale",
        percentage_diff: getPercentageDiff(was, variant.calculated_price.calculated_amount),
      }
    }
  }

  // A sale price list (e.g. the dashboard's scheduled sale): the struck-through price is the regular one, or the
  // compare-at price when that is higher. A "sale" that is not below the regular price is shown as a plain price.
  const now = variant.calculated_price.calculated_amount
  const isSale = variant.calculated_price.calculated_price?.price_list_type === "sale"
  const compare = isSale
    ? compareAtAmount(variant.metadata as Record<string, unknown> | null | undefined, variant.calculated_price.currency_code, now)
    : null
  const original = Math.max(variant.calculated_price.original_amount, compare ?? 0)
  const onSale = isSale && original > now

  return {
    calculated_price_number: now,
    calculated_price: convertToLocale({
      amount: now,
      currency_code: variant.calculated_price.currency_code,
    }),
    original_price_number: original,
    original_price: convertToLocale({
      amount: original,
      currency_code: variant.calculated_price.currency_code,
    }),
    currency_code: variant.calculated_price.currency_code,
    price_type: onSale ? "sale" : isSale ? "default" : variant.calculated_price.calculated_price.price_list_type,
    percentage_diff: getPercentageDiff(original, now),
  }
}

export function getProductPrice({
  product,
  variantId,
}: {
  product: HttpTypes.StoreProduct
  variantId?: string
}) {
  if (!product || !product.id) {
    throw new Error("No product provided")
  }

  const cheapestPrice = () => {
    if (!product || !product.variants?.length) {
      return null
    }

    const cheapestVariant = (product.variants as VariantWithPrice[])
      .filter((v) => !!v.calculated_price)
      .sort((a, b) => {
        return (
          (a.calculated_price?.calculated_amount ?? 0) -
          (b.calculated_price?.calculated_amount ?? 0)
        )
      })[0]

    return getPricesForVariant(cheapestVariant)
  }

  const variantPrice = () => {
    if (!product || !variantId) {
      return null
    }

    const variant = product.variants?.find(
      (v) => v.id === variantId || v.sku === variantId
    ) as VariantWithPrice | undefined

    if (!variant) {
      return null
    }

    return getPricesForVariant(variant)
  }

  return {
    product,
    cheapestPrice: cheapestPrice(),
    variantPrice: variantPrice(),
  }
}
