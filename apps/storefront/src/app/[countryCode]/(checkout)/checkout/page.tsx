import { getStoreLang } from "@lib/i18n/lang"
import { checkoutTexts } from "@lib/i18n/texts/checkout"
import { retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import PaymentWrapper from "@modules/checkout/components/payment-wrapper"
import CheckoutForm from "@modules/checkout/templates/checkout-form"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { ProTrackEvent } from "@pro/track"
import IntegrationSlot from "@modules/custom-integrations/integration-slot"

export async function generateMetadata(): Promise<Metadata> {
  return { title: checkoutTexts(getStoreLang()).metaTitle }
}

export default async function Checkout(props: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await props.params
  const cart = await retrieveCart()

  if (!cart) {
    return notFound()
  }

  const customer = await retrieveCustomer()

  return (
    <div className="grid grid-cols-1 small:grid-cols-[1fr_416px] content-container gap-x-40 py-12">
      <PaymentWrapper cart={cart}>
        <CheckoutForm cart={cart} customer={customer} />
      </PaymentWrapper>
      <CheckoutSummary cart={cart} />
      {/* custom integrations: checkout blocks (src/integrations, AGENTS.md) */}
      <div className="small:col-span-2">
        <IntegrationSlot name="checkout" cart={cart} countryCode={countryCode} />
      </div>
      <ProTrackEvent
        event={{
          type: "begin_checkout",
          cart_id: cart.id,
          value: Number(cart.total ?? 0),
          currency: cart.currency_code ?? "",
          items: (cart.items ?? []).map((i) => ({
              id: i.product_id ?? i.variant_id ?? i.id,
              title: i.product_title ?? i.title ?? undefined,
              variant_id: i.variant_id ?? undefined,
              quantity: i.quantity,
              price: Number(i.unit_price ?? 0),
            })),
        }}
      />
    </div>
  )
}
