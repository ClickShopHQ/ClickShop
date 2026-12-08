"use client"

import { formatShopDate } from "@lib/i18n/format"
import { useStoreLang } from "@lib/i18n/context"
import { orderTexts } from "@lib/i18n/texts/order"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@modules/common/components/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
  showStatus?: boolean
}

const OrderDetails = ({ order, showStatus }: OrderDetailsProps) => {
  const lang = useStoreLang()
  const t = orderTexts(lang)

  return (
    <div>
      <Text>
        {t.sentTo}{" "}
        <span
          className="text-ui-fg-medium-plus font-semibold"
          data-testid="order-email"
        >
          {order.email}
        </span>
        .
      </Text>
      <Text className="mt-2">
        {t.orderDate}{" "}
        <span data-testid="order-date">
          {formatShopDate(order.created_at, lang)}
        </span>
      </Text>
      <Text className="mt-2 text-ui-fg-interactive">
        {t.orderNumber} <span data-testid="order-id">{order.display_id}</span>
      </Text>

      <div className="flex items-center text-compact-small gap-x-4 mt-4">
        {showStatus && (
          <>
            <Text>
              {t.orderStatus}{" "}
              <span className="text-ui-fg-subtle " data-testid="order-status">
                {t.status(order.fulfillment_status)}
              </span>
            </Text>
            <Text>
              {t.paymentStatus}{" "}
              <span
                className="text-ui-fg-subtle "
                sata-testid="order-payment-status"
              >
                {t.status(order.payment_status)}
              </span>
            </Text>
          </>
        )}
      </div>
    </div>
  )
}

export default OrderDetails
