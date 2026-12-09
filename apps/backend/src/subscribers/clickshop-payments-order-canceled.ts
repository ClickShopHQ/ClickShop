import type { SubscriberArgs, SubscriberConfig } from '@medusajs/framework'
import { sendEvent } from '../modules/clickshop-payments/events'

/** ClickShop payments connector: tells the payments service about `order.canceled` (for invoicing). No-op when not configured. */
export default async function clickshopPaymentsOrderCanceled({ event, container }: SubscriberArgs<{ id: string }>) {
  await sendEvent(container, 'order.canceled', { orderId: event.data.id })
}

export const config: SubscriberConfig = { event: 'order.canceled' }
