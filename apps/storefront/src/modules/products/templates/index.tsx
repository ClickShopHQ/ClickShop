import React, { Suspense } from "react"

import VariantImageGallery from "@modules/products/components/image-gallery/variant-image-gallery"
import ProductActions from "@modules/products/components/product-actions"
import ProductOnboardingCta from "@modules/products/components/product-onboarding-cta"
import ProductTabs from "@modules/products/components/product-tabs"
import RelatedProducts from "@modules/products/components/related-products"
import ProductInfo from "@modules/products/templates/product-info"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import { notFound } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import type { StoreLang } from "@lib/i18n/types"
import { ProductReviewsBlock, type ProductReviewsData } from "@pro/reviews"
import { ProTrackEvent } from "@pro/track"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
  /** The product's reviews from the `src/pro` slot (null = no reviews add-on → the block is hidden). */
  reviews?: ProductReviewsData | null
  lang?: StoreLang
}

const ProductTemplate: React.FC<ProductTemplateProps> = ({
  product,
  region,
  countryCode,
  reviews = null,
  lang = "en",
}) => {
  if (!product || !product.id) {
    return notFound()
  }

  // "Viewed product" for the `@pro/track` slot: the cheapest variant's price.
  const prices = (product.variants ?? [])
    .map((v) => v.calculated_price?.calculated_amount)
    .filter((n): n is number => typeof n === "number")
  const viewPrice = prices.length ? Math.min(...prices) : undefined

  return (
    <>
      <ProTrackEvent
        event={{
          type: "view_item",
          item: { id: product.id, title: product.title ?? undefined, price: viewPrice },
          currency: region.currency_code ?? "",
        }}
      />
      <div
        className="content-container  flex flex-col small:flex-row small:items-start py-6 relative"
        data-testid="product-container"
      >
        <div className="flex flex-col small:sticky small:top-48 small:py-0 small:max-w-[300px] w-full py-8 gap-y-6">
          <ProductInfo product={product} />
          <ProductTabs product={product} lang={lang} />
        </div>
        <div className="block w-full relative">
          <VariantImageGallery product={product} />
        </div>
        <div className="flex flex-col small:sticky small:top-48 small:py-0 small:max-w-[300px] w-full py-8 gap-y-12">
          <ProductOnboardingCta />
          <ProductActions product={product} region={region} lang={lang} />
        </div>
      </div>
      {reviews && (
        <div className="content-container mt-16 small:mt-24">
          <ProductReviewsBlock productId={product.id} reviews={reviews} lang={lang} />
        </div>
      )}
      <div
        className="content-container my-16 small:my-32"
        data-testid="related-products-container"
      >
        <Suspense fallback={<SkeletonRelatedProducts />}>
          <RelatedProducts product={product} countryCode={countryCode} lang={lang} />
        </Suspense>
      </div>
    </>
  )
}

export default ProductTemplate
