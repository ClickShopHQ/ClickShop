import type { SubscriberArgs, SubscriberConfig } from '@medusajs/framework'
import { sendEvent } from '../modules/clickshop-payments/events'

/** ClickShop payments connector: tells the payments service about `payment.refunded` (for invoicing). No-op when not configured. */
export default async function clickshopPaymentsPaymentRefunded({ event, container }: SubscriberArgs<{ id: string }>) {
  await sendEvent(container, 'payment.refunded', { paymentId: event.data.id })
}

export const config: SubscriberConfig = { event: 'payment.refunded' }
