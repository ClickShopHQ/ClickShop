import { Metadata } from "next"
import { notFound } from "next/navigation"
import { listProducts } from "@lib/data/products"
import { getRegion, listRegions } from "@lib/data/regions"
import ProductTemplate from "@modules/products/templates"
import { HttpTypes } from "@medusajs/types"
import { isVariantInStock } from "@lib/util/inventory"
import {
  buildProductStructuredData,
  getPricedVariants,
  toJsonLd,
} from "@lib/util/product-structured-data"
import { getSiteOrigin, listCountryCodes } from "@lib/util/site"
import { storeName } from "@lib/runtime-env"
import { getStoreLang } from "@lib/i18n/lang"
import { loadProductReviews, withReviewsJsonLd } from "@pro/reviews"
import { decodeHandle } from "@lib/util/decode-handle"
import { descriptionText } from "@lib/util/product-description"
import IntegrationSlot from "@modules/custom-integrations/integration-slot"

type Props = {
  params: Promise<{ countryCode: string; handle: string }>
}

export const dynamic = "force-static"
// The store's cache time comes from its catalogue fetches (lib/data/cookies.ts getCacheOptions, set in the hosting
// panel); this is only the ceiling, one week = MAX_TTL_SECONDS in lib/cache-settings.ts. Next needs a literal here.
export const revalidate = 604800

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const handle = decodeHandle(params.handle)
  const region = await getRegion(params.countryCode)

  if (!region) {
    notFound()
  }

  const product = await listProducts({
    countryCode: params.countryCode,
    queryParams: { handle },
  }).then(({ response }) => response.products[0])

  if (!product) {
    notFound()
  }

  const [origin, regions] = await Promise.all([getSiteOrigin(), listRegions()])
  const path = `/products/${product.handle}`
  const productUrl = `${origin}/${params.countryCode}${path}`
  // the owner's own search-engine texts (dashboard product editor → metadata.seo_title / seo_description) win;
  // empty = the name and the description, as before
  const seo = (k: string) => {
    const v = (product.metadata as Record<string, unknown> | null | undefined)?.[k]
    return typeof v === "string" && v.trim() ? v.trim() : ""
  }
  const title = seo("seo_title") || `${product.title} | ${storeName()}`
  const description = seo("seo_description") || descriptionText(product.description) || product.title

  return {
    title,
    description,
    alternates: {
      canonical: productUrl,
      languages: Object.fromEntries(
        listCountryCodes(regions).map((code) => [
          `en-${code.toUpperCase()}`,
          `${origin}/${code}${path}`,
        ])
      ),
      types: { "text/markdown": `${productUrl}.md` },
    },
    openGraph: {
      title,
      description,
      url: productUrl,
      images: product.thumbnail ? [product.thumbnail] : [],
    },
  }
}

const ProductMetaTags = ({
  product,
  region,
}: {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
}) => {
  const variants = getPricedVariants(product)
  const cheapest = variants.reduce<HttpTypes.StoreProductVariant | undefined>(
    (min, v) =>
      !min ||
      v.calculated_price!.calculated_amount! <
        min.calculated_price!.calculated_amount!
        ? v
        : min,
    undefined
  )
  const currency = region.currency_code.toUpperCase()
  const amount = cheapest?.calculated_price?.calculated_amount?.toFixed(2)

  return (
    <>
      <meta property="og:type" content="product" />
      {amount && (
        <>
          <meta property="product:price:amount" content={amount} />
          <meta property="product:price:currency" content={currency} />
          <meta property="og:price:amount" content={amount} />
          <meta property="og:price:currency" content={currency} />
        </>
      )}
      <meta
        property="product:availability"
        content={variants.some(isVariantInStock) ? "in stock" : "out of stock"}
      />
    </>
  )
}

export default async function ProductPage(props: Props) {
  const params = await props.params
  const region = await getRegion(params.countryCode)

  if (!region) {
    notFound()
  }

  const pricedProduct = await listProducts({
    countryCode: params.countryCode,
    queryParams: { handle: decodeHandle(params.handle) },
  }).then(({ response }) => response.products[0])

  if (!pricedProduct) {
    notFound()
  }

  const [origin, reviews] = await Promise.all([
    getSiteOrigin(),
    loadProductReviews(pricedProduct),
  ])
  const structuredData = withReviewsJsonLd(
    buildProductStructuredData({
      product: pricedProduct,
      region,
      countryCode: params.countryCode,
      productUrl: `${origin}/${params.countryCode}/products/${pricedProduct.handle}`,
    }),
    reviews
  )

  return (
    <>
      <ProductMetaTags product={pricedProduct} region={region} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
      />
      <ProductTemplate
        product={pricedProduct}
        region={region}
        countryCode={params.countryCode}
        reviews={reviews}
        lang={getStoreLang()}
      />
      {/* custom integrations: product-page blocks (src/integrations, AGENTS.md) */}
      <IntegrationSlot name="product" product={pricedProduct} countryCode={params.countryCode} />
    </>
  )
}
