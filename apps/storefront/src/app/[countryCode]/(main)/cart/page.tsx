import { retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import CartTemplate from "@modules/cart/templates"
import { getStoreLang } from "@lib/i18n/lang"
import { cartTexts } from "@lib/i18n/texts/cart"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import IntegrationSlot from "@modules/custom-integrations/integration-slot"

export async function generateMetadata(): Promise<Metadata> {
  const t = cartTexts(getStoreLang())
  return { title: t.metaTitle, description: t.metaDescription }
}

export default async function Cart(props: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await props.params
  const cart = await retrieveCart().catch((error) => {
    console.error(error)
    return notFound()
  })

  const customer = await retrieveCustomer()

  return (
    <>
      <CartTemplate cart={cart} customer={customer} />
      {/* custom integrations: cart-page blocks (src/integrations, AGENTS.md) */}
      <IntegrationSlot name="cart" cart={cart} countryCode={countryCode} />
    </>
  )
}
