import { upsellProducts } from "@lib/data/linked-products"
import { getRegion } from "@lib/data/regions"
import { HttpTypes } from "@medusajs/types"
import Product from "../product-preview"
import { productTexts, type ProductLang } from "@modules/products/texts"

type RelatedProductsProps = {
  product: HttpTypes.StoreProduct
  countryCode: string
  lang?: ProductLang
}

/**
 * "You may also like": the products the owner linked to this one (product.metadata.cs_upsells, picked in the shop
 * dashboard), else up to 4 other products from its category (lib/data/linked-products.ts).
 */
export default async function RelatedProducts({
  product,
  countryCode,
  lang = "en",
}: RelatedProductsProps) {
  const t = productTexts(lang)
  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  const products = await upsellProducts(product, countryCode)

  if (!products.length) {
    return null
  }

  return (
    <div className="product-page-constraint" data-testid="upsell-products">
      <div className="flex flex-col items-center text-center mb-16">
        <span className="text-base-regular text-gray-600 mb-6">
          {t.related}
        </span>
        <p className="text-2xl-regular text-ui-fg-base max-w-lg">
          {t.relatedText}
        </p>
      </div>

      <ul className="grid grid-cols-2 small:grid-cols-3 medium:grid-cols-4 gap-x-6 gap-y-8">
        {products.map((product) => (
          <li key={product.id}>
            <Product region={region} product={product} />
          </li>
        ))}
      </ul>
    </div>
  )
}
