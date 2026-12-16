import { crossSellProducts } from "@lib/data/linked-products"
import { getRegion } from "@lib/data/regions"
import { getStoreLang } from "@lib/i18n/lang"
import { cartTexts } from "@lib/i18n/texts/cart"
import { HttpTypes } from "@medusajs/types"
import ProductPreview from "@modules/products/components/product-preview"

/**
 * "Worth adding" under the cart: what the owner linked as "bought together" to the products in the cart
 * (product.metadata.cs_cross_sells, picked in the shop dashboard), else up to 4 products from the same categories
 * (lib/data/linked-products.ts). A design may replace this file to draw them its own way.
 */
export default async function CartCrossSells({ cart, countryCode }: { cart: HttpTypes.StoreCart | null; countryCode: string }) {
  if (!cart?.items?.length) return null
  const [region, products] = await Promise.all([getRegion(countryCode), crossSellProducts(cart, countryCode)])
  if (!region || !products.length) return null
  const t = cartTexts(getStoreLang())
  return (
    <div className="content-container pb-12" data-testid="cart-cross-sells">
      <div className="flex flex-col mb-8">
        <h2 className="text-2xl-regular text-ui-fg-base">{t.crossSells}</h2>
        <p className="text-base-regular text-ui-fg-subtle">{t.crossSellsText}</p>
      </div>
      <ul className="grid grid-cols-2 small:grid-cols-4 gap-x-6 gap-y-8">
        {products.map((p) => (
          <li key={p.id}>
            <ProductPreview region={region} product={p} />
          </li>
        ))}
      </ul>
    </div>
  )
}
