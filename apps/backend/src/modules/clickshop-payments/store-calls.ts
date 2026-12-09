import { connectorEnv, PROVIDER_ID, verifySignature } from './lib'

/*
 * The two calls the ClickShop payments service makes to this store (src/api/hooks/clickshop-payments/*), signed with
 * the store's key. They let the service finish an order the buyer paid for but never came back from, and tell a
 * payment session that was dropped from one that still exists.
 */

/** Express-style middleware: 404 when the connector is off, 401 on a bad signature. Needs the RAW body. */
export function requireServiceSignature(req: any, res: any, next: (err?: unknown) => void) {
  const env = connectorEnv()
  if (!env) return res.status(404).json({ error: 'not_found' })
  if (!verifySignature(req.rawBody, req.headers, env.token)) {
    return res.status(401).json({ error: 'bad_signature' })
  }
  return next()
}

const SESSION_RE = /^payses_[0-9A-Za-z]{10,40}$/
const CART_RE = /^cart_[0-9A-Za-z]{10,40}$/

export const isSessionId = (v: unknown): v is string => typeof v === 'string' && SESSION_RE.test(v)
export const isCartId = (v: unknown): v is string => typeof v === 'string' && CART_RE.test(v)

/** True only if the Medusa payment session exists and is not deleted. */
export async function sessionExists(pg: any, sessionId: string): Promise<boolean> {
  const row = await pg('payment_session').select('id').where({ id: sessionId }).whereNull('deleted_at').first()
  return !!row
}

/** The cart of a payment session (through its payment collection), or null. */
export async function cartOfSession(pg: any, sessionId: string): Promise<string | null> {
  const row = await pg('payment_session as ps')
    .join('cart_payment_collection as cpc', 'cpc.payment_collection_id', 'ps.payment_collection_id')
    .select('cpc.cart_id')
    .where('ps.id', sessionId)
    .whereNull('cpc.deleted_at')
    .first()
  return row?.cart_id ?? null
}

/** The order a cart became, and the payment session its ClickShop payment came from. */
export async function orderOfCart(pg: any, cartId: string): Promise<{ order_id: string; payment_session_id: string | null } | null> {
  const order = await pg('order_cart').select('order_id').where({ cart_id: cartId }).whereNull('deleted_at').first()
  if (!order) return null
  const payment = await pg('order_payment_collection as opc')
    .join('payment as p', 'p.payment_collection_id', 'opc.payment_collection_id')
    .select('p.payment_session_id')
    .where('opc.order_id', order.order_id)
    .where('p.provider_id', PROVIDER_ID)
    .whereNull('opc.deleted_at')
    .whereNull('p.deleted_at')
    .orderBy('p.created_at', 'desc')
    .first()
  return { order_id: order.order_id, payment_session_id: payment?.payment_session_id ?? null }
}

export type CompleteDeps = {
  pg: any
  completeCart: (cartId: string) => Promise<void>
  logger?: { warn(msg: string): void }
}

/**
 * Idempotent: a cart that already has an order is never completed again — its order (and the session that paid it)
 * is returned, so the service can tell "paid twice". Otherwise the cart is completed (Medusa's completeCartWorkflow,
 * which authorizes the payment by asking the service) and the new order returned, or order_id null when it did not
 * become one.
 */
export async function completeForService(
  deps: CompleteDeps,
  body: { cart_id?: unknown; session_id?: unknown }
): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!isCartId(body.cart_id) || !isSessionId(body.session_id)) {
    return { status: 400, body: { error: 'invalid_request' } }
  }
  const cartId = body.cart_id
  const existing = await orderOfCart(deps.pg, cartId)
  if (existing) return { status: 200, body: existing }

  const sessionCart = await cartOfSession(deps.pg, body.session_id)
  if (sessionCart !== cartId) {
    return { status: 200, body: { order_id: null, payment_session_id: null, error: 'session_not_in_cart' } }
  }
  try {
    await deps.completeCart(cartId)
  } catch (e: any) {
    deps.logger?.warn(`ClickShop payments: completing cart ${cartId} for the service failed: ${e?.message ?? e}`)
  }
  const after = await orderOfCart(deps.pg, cartId)
  return { status: 200, body: after ?? { order_id: null, payment_session_id: null } }
}
