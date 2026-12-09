import { ContainerRegistrationKeys } from '@medusajs/framework/utils'
import { ClickShopPaymentsClient, clientFromEnv, ServiceError } from './client'

/*
 * Order snapshots for the payments service's invoicing (POST /v1/events). Sent only when the connector is
 * configured, and only for orders paid through a real payment provider (not the manual one). Fire-and-forget: a
 * failure never touches the order; a few retries, then a log line. The service is idempotent on type + id.
 */

export type EventType = 'order.placed' | 'payment.captured' | 'payment.refunded' | 'order.canceled'

export const ORDER_FIELDS = [
  'id',
  'display_id',
  'email',
  'currency_code',
  'total',
  'tax_total',
  'created_at',
  'items.id',
  'items.title',
  'items.product_title',
  'items.variant_title',
  'items.quantity',
  'items.unit_price',
  'items.total',
  'items.tax_total',
  'shipping_methods.name',
  'shipping_methods.total',
  'shipping_methods.tax_total',
  'billing_address.first_name',
  'billing_address.last_name',
  'billing_address.company',
  'billing_address.phone',
  'billing_address.address_1',
  'billing_address.city',
  'billing_address.postal_code',
  'billing_address.country_code',
  'shipping_address.first_name',
  'shipping_address.last_name',
  'shipping_address.phone',
  'shipping_address.address_1',
  'shipping_address.city',
  'shipping_address.postal_code',
  'shipping_address.country_code',
]

export const PAYMENT_FIELDS = [
  'id',
  'provider_id',
  'currency_code',
  'amount',
  'data',
  'captures.id',
  'captures.amount',
  'captures.created_at',
  'refunds.id',
  'refunds.amount',
  'refunds.status',
  'refunds.created_at',
]

const isRealProvider = (p: any) => !!p?.provider_id && !String(p.provider_id).startsWith('pp_system')

const num = (v: any): number | null => {
  if (v === null || v === undefined) return null
  const raw = typeof v === 'object' && v !== null && 'numeric' in v ? (v as any).numeric : v
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}
const iso = (v: any): string | null => (v ? new Date(v).toISOString() : null)

/** The order as the service receives it: plain JSON, amounts as numbers in major units. */
export function buildSnapshot(order: any): Record<string, unknown> {
  const payments = (order.payment_collections ?? []).flatMap((pc: any) => pc?.payments ?? []).filter(Boolean)
  return {
    id: order.id,
    display_id: order.display_id ?? null,
    email: order.email ?? null,
    currency_code: order.currency_code ?? null,
    total: num(order.total),
    tax_total: num(order.tax_total),
    created_at: iso(order.created_at),
    items: (order.items ?? []).map((i: any) => ({
      id: i.id,
      title: i.title ?? null,
      product_title: i.product_title ?? null,
      variant_title: i.variant_title ?? null,
      quantity: num(i.quantity),
      unit_price: num(i.unit_price),
      total: num(i.total),
      tax: num(i.tax_total),
    })),
    shipping: (order.shipping_methods ?? []).map((s: any) => ({ name: s.name ?? null, total: num(s.total), tax: num(s.tax_total) })),
    billing_address: order.billing_address ?? null,
    shipping_address: order.shipping_address ?? null,
    payments: payments.map((p: any) => ({
      id: p.id,
      provider_id: p.provider_id,
      currency_code: p.currency_code ?? null,
      amount: num(p.amount),
      data: p.data ?? null,
      captures: (p.captures ?? []).map((c: any) => ({ id: c.id, amount: num(c.amount), created_at: iso(c.created_at) })),
      refunds: (p.refunds ?? []).map((r: any) => ({
        id: r.id,
        amount: num(r.amount),
        status: r.status ?? null,
        created_at: iso(r.created_at),
      })),
    })),
  }
}

/** Newest capture / refund of one payment, for the event's idempotency id. */
function newest(list: any[] | undefined): any | null {
  const all = (list ?? []).filter(Boolean)
  if (!all.length) return null
  return all.reduce((a, b) => (new Date(b.created_at).getTime() > new Date(a.created_at).getTime() ? b : a))
}

export async function loadOrder(container: any, orderId: string): Promise<any | null> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: 'order',
    fields: [...ORDER_FIELDS, ...PAYMENT_FIELDS.map((f) => `payment_collections.payments.${f}`)],
    filters: { id: orderId },
  })
  return (data as any[])[0] ?? null
}

export async function orderIdOfPayment(container: any, paymentId: string): Promise<string | null> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: 'payment', fields: ['id', 'payment_collection.order.id'], filters: { id: paymentId } })
  return (data as any[])[0]?.payment_collection?.order?.id ?? null
}

export type EventBody = { type: EventType; id: string; occurred_at: string; payment_id?: string; order: Record<string, unknown> }

/** The event for an order (order.*) or one of its payments (payment.*), or null when there is nothing to send. */
export function eventFor(type: EventType, order: any, paymentId?: string, now: Date = new Date()): EventBody | null {
  const snapshot = buildSnapshot(order)
  const payments = snapshot.payments as any[]
  if (!payments.some(isRealProvider)) return null
  let id = String(order.id)
  let payment_id: string | undefined
  if (type === 'payment.captured' || type === 'payment.refunded') {
    const p = payments.find((x) => x.id === paymentId)
    if (!p || !isRealProvider(p)) return null
    const last = newest(type === 'payment.captured' ? p.captures : p.refunds)
    id = `${p.id}:${last?.id ?? 'none'}`
    payment_id = p.id
  }
  return { type, id, occurred_at: now.toISOString(), ...(payment_id ? { payment_id } : {}), order: snapshot }
}

export async function postEvent(
  client: ClickShopPaymentsClient,
  body: EventBody,
  opts: { attempts?: number; delayMs?: number; sleep?: (ms: number) => Promise<void> } = {}
): Promise<boolean> {
  const attempts = opts.attempts ?? 3
  const delay = opts.delayMs ?? 2000
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)))
  for (let i = 0; i < attempts; i++) {
    if (i) await sleep(delay * i)
    try {
      await client.call('POST', '/v1/events', body)
      return true
    } catch (e) {
      // A refused token or a bad request will not get better by asking again.
      if (e instanceof ServiceError && e.status >= 400 && e.status < 500 && e.status !== 429) return false
    }
  }
  return false
}

/** What every subscriber runs. Never throws. */
export async function sendEvent(container: any, type: EventType, ref: { orderId?: string; paymentId?: string }) {
  const client = clientFromEnv()
  if (!client) return
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    const orderId = ref.orderId ?? (ref.paymentId ? await orderIdOfPayment(container, ref.paymentId) : null)
    if (!orderId) return
    const order = await loadOrder(container, orderId)
    if (!order) return
    const body = eventFor(type, order, ref.paymentId)
    if (!body) return
    if (!(await postEvent(client, body))) {
      logger.warn(`ClickShop payments: could not send ${type} for order ${orderId} to the payments service`)
    }
  } catch (e: any) {
    logger.warn(`ClickShop payments: ${type} event failed: ${e?.message ?? e}`)
  }
}
