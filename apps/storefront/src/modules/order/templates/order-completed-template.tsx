import { getStoreLang } from "@lib/i18n/lang"
import { orderTexts } from "@lib/i18n/texts/order"
import { Heading } from "@modules/common/components/ui"
import { cookies as nextCookies } from "next/headers"

import CartTotals from "@modules/common/components/cart-totals"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OnboardingCta from "@modules/order/components/onboarding-cta"
import OrderDetails from "@modules/order/components/order-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import { ProOrderExtra } from "@pro/order-extra"
import PaymentDetails from "@modules/order/components/payment-details"
import { HttpTypes } from "@medusajs/types"
import { ProTrackEvent } from "@pro/track"

type OrderCompletedTemplateProps = {
  order: HttpTypes.StoreOrder
}

export default async function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  const t = orderTexts(getStoreLang())
  const cookies = await nextCookies()

  const isOnboarding = cookies.get("_medusa_onboarding")?.value === "true"

  return (
    <div className="py-6 min-h-[calc(100vh-64px)]">
      <div className="content-container flex flex-col justify-center items-center gap-y-10 max-w-4xl h-full w-full">
        {isOnboarding && <OnboardingCta orderId={order.id} />}
        <ProTrackEvent
          event={{
            type: "purchase",
            order_id: order.id,
            value: Number(order.total ?? 0),
            currency: order.currency_code ?? "",
            items: (order.items ?? []).map((i) => ({
              id: i.product_id ?? i.variant_id ?? i.id,
              title: i.product_title ?? i.title ?? undefined,
              variant_id: i.variant_id ?? undefined,
              quantity: i.quantity,
              price: Number(i.unit_price ?? 0),
            })),
          }}
        />
        <div
          className="flex flex-col gap-4 max-w-4xl h-full bg-white w-full py-10"
          data-testid="order-complete-container"
        >
          <Heading
            level="h1"
            className="flex flex-col gap-y-3 text-ui-fg-base text-3xl mb-4"
          >
            <span>{t.thankYou}</span>
            <span>{t.placed}</span>
          </Heading>
          <OrderDetails order={order} />
          <Heading level="h2" className="flex flex-row text-3xl-regular">
            {t.summary}
          </Heading>
          <Items order={order} />
          <CartTotals totals={order} />
          <ProOrderExtra orderId={order.id} />
          <ShippingDetails order={order} />
          <PaymentDetails order={order} />
          <Help />
        </div>
      </div>
    </div>
  )
}
