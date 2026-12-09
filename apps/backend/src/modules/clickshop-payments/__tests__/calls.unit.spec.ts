import { completeForService } from '../store-calls'
import { eventFor, postEvent } from '../events'
import { planRegionLinks } from '../regions'
import { ClickShopPaymentsClient } from '../client'
import { normaliseConfig } from '../lib'

const CART = 'cart_01ABCDEFGHJKLMNOP'
const SESSION = 'payses_01ABCDEFGHJKLMNOP'

/** A tiny knex stand-in: answers `.first()` per table from a function of the call count. */
function pg(answers: Record<string, () => any>) {
  const fn: any = (table: string) => {
    const key = table.split(' ')[0]
    const q: any = {}
    for (const m of ['select', 'where', 'whereNull', 'join', 'orderBy']) q[m] = () => q
    q.first = async () => answers[key]?.()
    return q
  }
  return fn
}

describe('complete (service → store)', () => {
  it('a cart that already has an order is not completed again', async () => {
    const completeCart = jest.fn()
    const r = await completeForService(
      {
        pg: pg({ order_cart: () => ({ order_id: 'order_1' }), order_payment_collection: () => ({ payment_session_id: 'payses_other' }) }),
        completeCart,
      },
      { cart_id: CART, session_id: SESSION }
    )
    expect(r.body).toEqual({ order_id: 'order_1', payment_session_id: 'payses_other' })
    expect(completeCart).not.toHaveBeenCalled()
  })

  it('completes the cart and returns the new order', async () => {
    let ordered = false
    const r = await completeForService(
      {
        pg: pg({
          order_cart: () => (ordered ? { order_id: 'order_2' } : undefined),
          payment_session: () => ({ cart_id: CART }),
          order_payment_collection: () => ({ payment_session_id: SESSION }),
        }),
        completeCart: async () => {
          ordered = true
        },
      },
      { cart_id: CART, session_id: SESSION }
    )
    expect(r.body).toEqual({ order_id: 'order_2', payment_session_id: SESSION })
  })

  it('order_id null when the cart did not complete; 400 on bad ids', async () => {
    const r = await completeForService(
      {
        pg: pg({ order_cart: () => undefined, payment_session: () => ({ cart_id: CART }) }),
        completeCart: async () => {
          throw new Error('Payment authorization failed')
        },
      },
      { cart_id: CART, session_id: SESSION }
    )
    expect(r).toMatchObject({ status: 200, body: { order_id: null } })
    expect((await completeForService({ pg: pg({}), completeCart: jest.fn() }, { cart_id: 'x', session_id: SESSION })).status).toBe(400)
  })
})

describe('events', () => {
  const order = {
    id: 'order_1',
    display_id: 7,
    currency_code: 'ils',
    items: [{ id: 'i1', title: 'Mug', quantity: 2, unit_price: 30, total: 60, tax_total: 0 }],
    payment_collections: [
      {
        payments: [
          {
            id: 'pay_1',
            provider_id: 'pp_clickshop_clickshop',
            captures: [
              { id: 'capt_a', amount: 10, created_at: '2026-12-08T10:00:00Z' },
              { id: 'capt_b', amount: 50, created_at: '2026-12-08T11:00:00Z' },
            ],
            refunds: [],
          },
        ],
      },
    ],
  }

  it('order events use the order id; payment events the newest capture/refund', () => {
    expect(eventFor('order.placed', order)!.id).toBe('order_1')
    expect(eventFor('payment.captured', order, 'pay_1')!.id).toBe('pay_1:capt_b')
    const snap = eventFor('order.placed', order)!.order as any
    expect(snap.items[0]).toMatchObject({ title: 'Mug', quantity: 2, unit_price: 30, total: 60, tax: 0 })
    const withRefund = {
      ...order,
      payment_collections: [
        { payments: [{ ...order.payment_collections[0].payments[0], refunds: [{ id: 'ref_1', amount: 5, status: 'succeeded', created_at: '2026-12-08T12:00:00Z' }] }] },
      ],
    }
    const ev = eventFor('payment.refunded', withRefund, 'pay_1')!
    expect(ev.id).toBe('pay_1:ref_1')
    expect(ev.id).toMatch(/^[A-Za-z0-9_:.-]{1,128}$/)
    expect((ev.order as any).payments[0].refunds[0]).toEqual({ id: 'ref_1', amount: 5, status: 'succeeded', created_at: '2026-12-08T12:00:00.000Z' })
  })

  it('nothing is sent for an order paid only by the manual provider', () => {
    const manual = { ...order, payment_collections: [{ payments: [{ id: 'p', provider_id: 'pp_system_default' }] }] }
    expect(eventFor('order.placed', manual)).toBeNull()
  })

  it('retries a 5xx, not a 4xx', async () => {
    let n = 0
    const fetch5 = async () => {
      n++
      return { status: n < 3 ? 503 : 202, ok: n >= 3, text: async () => '' }
    }
    const c5 = new ClickShopPaymentsClient({ url: 'https://pay.example.test', token: 't' }, fetch5 as any)
    expect(await postEvent(c5, eventFor('order.placed', order)!, { sleep: async () => {} })).toBe(true)
    expect(n).toBe(3)
    let m = 0
    const fetch4 = async () => {
      m++
      return { status: 401, ok: false, text: async () => '{"error":"unavailable"}' }
    }
    const c4 = new ClickShopPaymentsClient({ url: 'https://pay.example.test', token: 't' }, fetch4 as any)
    expect(await postEvent(c4, eventFor('order.placed', order)!, { sleep: async () => {} })).toBe(false)
    expect(m).toBe(1)
  })
})

describe('region links', () => {
  const regions = [
    { id: 'reg_il', currency_code: 'ils', payment_providers: [] },
    { id: 'reg_us', currency_code: 'usd', payment_providers: [{ id: 'pp_clickshop_clickshop' }] },
  ]
  it('links the currencies the service takes, unlinks the rest', () => {
    expect(planRegionLinks(regions, normaliseConfig({ enabled: true, currencies: ['ils'] }))).toEqual({ add: ['reg_il'], remove: ['reg_us'] })
    expect(planRegionLinks(regions, normaliseConfig({ enabled: true, currencies: ['*'] }))).toEqual({ add: ['reg_il'], remove: [] })
  })
  it('disabled or refused → offered nowhere', () => {
    expect(planRegionLinks(regions, normaliseConfig({ enabled: false, currencies: ['*'] }))).toEqual({ add: [], remove: ['reg_us'] })
    expect(planRegionLinks(regions, null)).toEqual({ add: [], remove: ['reg_us'] })
  })
})
