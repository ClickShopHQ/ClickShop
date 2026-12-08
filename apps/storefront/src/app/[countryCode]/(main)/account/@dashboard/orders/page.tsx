import { Metadata } from "next"
import { getStoreLang } from "@lib/i18n/lang"
import { accountTexts } from "@lib/i18n/texts/account"

import OrderOverview from "@modules/account/components/order-overview"
import { notFound } from "next/navigation"
import { listOrders } from "@lib/data/orders"
import { retrieveCustomer } from "@lib/data/customer"
import EarlierOrders from "@modules/account/components/earlier-orders"
import Divider from "@modules/common/components/divider"
import TransferRequestForm from "@modules/account/components/transfer-request-form"

export function generateMetadata(): Metadata {
  const t = accountTexts(getStoreLang())
  return { title: t.metaOrdersTitle, description: t.metaOrdersDescription }
}

export default async function Orders() {
  const [orders, customer] = await Promise.all([listOrders(), retrieveCustomer()])

  if (!orders) {
    notFound()
  }
  const t = accountTexts(getStoreLang())

  // Orders imported from the store's previous shop (customer.metadata.shopify_orders).
  const earlier = customer?.metadata?.shopify_orders
  const hasEarlierOrders = Array.isArray(earlier) && earlier.length > 0

  return (
    <div className="w-full" data-testid="orders-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <h1 className="text-2xl-semi">{t.orders}</h1>
        <p className="text-base-regular">
          {t.ordersIntro}
        </p>
      </div>
      <div>
        {/* With only earlier (imported) orders, skip the "no orders yet" message. */}
        {(orders.length > 0 || !hasEarlierOrders) && <OrderOverview orders={orders} />}
        {hasEarlierOrders && (
          <>
            {orders.length > 0 && <Divider className="mb-8 mt-8" />}
            <EarlierOrders metadata={customer?.metadata} />
          </>
        )}
        <Divider className="mb-8 mt-8" />
        <TransferRequestForm />
      </div>
    </div>
  )
}
