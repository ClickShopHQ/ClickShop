import { listCartShippingMethods } from "@lib/data/fulfillment"
import { listCartPaymentMethods } from "@lib/data/payment"
import { HttpTypes } from "@medusajs/types"
import Addresses from "@modules/checkout/components/addresses"
import Payment from "@modules/checkout/components/payment"
import Review from "@modules/checkout/components/review"
import Shipping from "@modules/checkout/components/shipping"
import { getStoreLang } from "@lib/i18n/lang"
import { checkoutTexts } from "@lib/i18n/texts/checkout"
import { cartNeedsShipping } from "@lib/util/needs-shipping"
import { Heading, Text } from "@modules/common/components/ui"

export default async function CheckoutForm({
  cart,
  customer,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}) {
  if (!cart) {
    return null
  }

  // only digital products (lib/util/needs-shipping.ts): no delivery step at all
  const needsShipping = cartNeedsShipping(cart)
  const shippingMethods = needsShipping ? await listCartShippingMethods(cart.id) : []
  const paymentMethods = await listCartPaymentMethods(cart.region?.id ?? "")

  if (!shippingMethods || !paymentMethods) {
    return null
  }
  const t = checkoutTexts(getStoreLang())

  return (
    <div className="w-full grid grid-cols-1 gap-y-8">
      <Addresses cart={cart} customer={customer} />

      {needsShipping ? (
        <Shipping cart={cart} availableShippingMethods={shippingMethods} />
      ) : (
        <div className="bg-white" data-testid="checkout-no-delivery">
          <Heading level="h2" className="text-3xl-regular mb-4">
            {t.delivery}
          </Heading>
          <Text className="text-ui-fg-subtle">{t.noDelivery}</Text>
        </div>
      )}

      <Payment cart={cart} availablePaymentMethods={paymentMethods} />

      <Review cart={cart} />
    </div>
  )
}
