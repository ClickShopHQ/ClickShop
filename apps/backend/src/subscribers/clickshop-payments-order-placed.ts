import type { SubscriberArgs, SubscriberConfig } from '@medusajs/framework'
import { sendEvent } from '../modules/clickshop-payments/events'

/** ClickShop payments connector: tells the payments service about `order.placed` (for invoicing). No-op when not configured. */
export default async function clickshopPaymentsOrderPlaced({ event, container }: SubscriberArgs<{ id: string }>) {
  await sendEvent(container, 'order.placed', { orderId: event.data.id })
}

export const config: SubscriberConfig = { event: 'order.placed' }
