import { ClickShopPaymentsClient, CONFIG_TTL_MS } from '../client'
import ClickShopPaymentsProviderService from '../service'
import { signBody } from '../lib'

const TOKEN = 'csp_test-token-not-a-secret'
const URL_ = 'https://pay.example.test'

type Call = { url: string; method: string; body: any; auth: string }

/** A fake service: answers by "METHOD path" from a table; records every call. */
function fakeFetch(routes: Record<string, (body: any) => { status?: number; json: any }>) {
  const calls: Call[] = []
  const fetch = async (url: string, init: any) => {
    const path = url.slice(URL_.length)
    const body = init.body ? JSON.parse(init.body) : undefined
    calls.push({ url: path, method: init.method, body, auth: init.headers.authorization })
    const h = routes[`${init.method} ${path}`]
    const r = h ? h(body) : { status: 404, json: { error: 'not_found' } }
    const status = r.status ?? 200
    return { status, ok: status >= 200 && status < 300, text: async () => JSON.stringify(r.json) }
  }
  return { fetch, calls }
}

function knex(rows: Record<string, any>) {
  return (table: string) => {
    const q: any = {
      select: () => q,
      where: () => q,
      whereNull: () => q,
      first: async () => rows[table],
    }
    return q
  }
}

const logger = { warn: jest.fn(), info: jest.fn(), error: jest.fn() } as any
const CONFIG = { enabled: true, processor: 'payplus', test_mode: true, title: { he: 'כרטיס אשראי', en: 'Credit card' }, currencies: ['ils'] }

function make(routes: Record<string, (body: any) => { status?: number; json: any }>, rows: Record<string, any> = {}) {
  const f = fakeFetch({ 'GET /v1/config': () => ({ json: CONFIG }), ...routes })
  const client = new ClickShopPaymentsClient({ url: URL_, token: TOKEN }, f.fetch as any)
  const svc = new ClickShopPaymentsProviderService({ logger, __pg_connection__: knex(rows) } as any, {
    client,
    sleep: async () => {},
  })
  return { svc, calls: f.calls }
}

beforeAll(() => {
  process.env.STORE_BASE_URL = 'https://shop.example.test'
})

const SESSION = 'payses_01ABCDEFGHJKLMNOP'
const DATA = { id: 'cspses_1', amount: '120.00', currency: 'ils', session_id: SESSION }

describe('initiatePayment', () => {
  it('opens a session for the exact amount and returns the redirect', async () => {
    const { svc, calls } = make({
      'POST /v1/sessions': () => ({ json: { id: 'cspses_1', redirect_url: 'https://pay.example.test/p/1', status: 'pending' } }),
    })
    const out = await svc.initiatePayment({
      amount: 120,
      currency_code: 'ILS',
      data: { session_id: SESSION, cart_id: 'cart_01ABCDEFGHJKLMNOP', country_code: 'il', lang: 'he' },
      context: {},
    } as any)
    expect(out.status).toBe('pending')
    expect(out.data).toMatchObject({ id: 'cspses_1', redirect_url: 'https://pay.example.test/p/1', amount: '120.00', currency: 'ils' })
    const post = calls.find((c) => c.method === 'POST')!
    expect(post.auth).toBe(`Bearer ${TOKEN}`)
    expect(post.body).toMatchObject({
      session_id: SESSION,
      amount: '120.00',
      currency: 'ils',
      capture: 'auto',
      return_url: 'https://shop.example.test/api/payment-return?provider=clickshop&country_code=il',
    })
  })

  it('a revoked token reads as "unavailable"', async () => {
    const { svc } = make({ 'GET /v1/config': () => ({ status: 401, json: { error: 'unavailable' } }) })
    await expect(
      svc.initiatePayment({ amount: 10, currency_code: 'ils', data: { session_id: SESSION }, context: {} } as any)
    ).rejects.toThrow(/unavailable/)
  })

  it('refuses a currency the service does not take, and a disabled store', async () => {
    const { svc } = make({})
    await expect(svc.initiatePayment({ amount: 10, currency_code: 'usd', data: { session_id: SESSION } } as any)).rejects.toThrow(/USD/)
    const off = make({ 'GET /v1/config': () => ({ json: { ...CONFIG, enabled: false } }) })
    await expect(off.svc.initiatePayment({ amount: 10, currency_code: 'ils', data: { session_id: SESSION } } as any)).rejects.toThrow(
      /unavailable/
    )
  })

  it('reads the config once per TTL', async () => {
    const { svc, calls } = make({
      'POST /v1/sessions': () => ({ json: { id: 'cspses_1', redirect_url: 'https://pay.example.test/p/1' } }),
    })
    for (let i = 0; i < 3; i++) await svc.initiatePayment({ amount: 10, currency_code: 'ils', data: { session_id: SESSION } } as any)
    expect(calls.filter((c) => c.url === '/v1/config')).toHaveLength(1)
    expect(CONFIG_TTL_MS).toBeLessThanOrEqual(60_000)
  })

  it('refuses a non-https redirect', async () => {
    const { svc } = make({ 'POST /v1/sessions': () => ({ json: { id: 'cspses_1', redirect_url: 'http://evil.test/' } }) })
    await expect(svc.initiatePayment({ amount: 10, currency_code: 'ils', data: { session_id: SESSION } } as any)).rejects.toThrow(
      /no payment page/
    )
  })
})

describe('authorizePayment', () => {
  it.each([
    ['authorized', 'authorized'],
    ['captured', 'captured'],
    ['failed', 'error'],
    ['given_back', 'error'],
    ['canceled', 'canceled'],
  ])('service %s → Medusa %s', async (remote, medusa) => {
    const { svc } = make({ 'GET /v1/sessions/cspses_1': () => ({ json: { id: 'cspses_1', status: remote, amount: '120.00', currency: 'ils' } }) })
    const out = await svc.authorizePayment({ data: DATA } as any)
    expect(out.status).toBe(medusa)
  })

  it('asks again while pending, then stays pending (not error)', async () => {
    let n = 0
    const { svc } = make({
      'GET /v1/sessions/cspses_1': () => ({ json: { id: 'cspses_1', status: n++ < 5 ? 'pending' : 'authorized', amount: '120.00', currency: 'ils' } }),
    })
    const out = await svc.authorizePayment({ data: DATA } as any)
    expect(out.status).toBe('pending')
    expect(n).toBe(3)
  })

  it('a paid session for another amount or currency is not accepted', async () => {
    const a = make({ 'GET /v1/sessions/cspses_1': () => ({ json: { id: 'cspses_1', status: 'captured', amount: '1.00', currency: 'ils' } }) })
    expect((await a.svc.authorizePayment({ data: DATA } as any)).status).toBe('error')
    const c = make({ 'GET /v1/sessions/cspses_1': () => ({ json: { id: 'cspses_1', status: 'captured', amount: '120.00', currency: 'usd' } }) })
    expect((await c.svc.authorizePayment({ data: DATA } as any)).status).toBe('error')
  })
})

describe('capture / refund', () => {
  it('forwards the amount Medusa asked for (the capture row) and its id as the idempotency key', async () => {
    const { svc, calls } = make(
      { 'POST /v1/sessions/cspses_1/capture': (b) => ({ json: { id: 'cspses_1', status: 'captured', amount: b.amount, currency: 'ils' } }) },
      { capture: { amount: 50, raw_amount: { value: '49.9' } } }
    )
    await svc.capturePayment({ data: DATA, context: { idempotency_key: 'capt_123' } } as any)
    const post = calls.find((c) => c.url.endsWith('/capture'))!
    expect(post.body).toEqual({ amount: '49.90', idempotency_key: 'capt_123' })
  })

  it('charges nothing when the capture amount cannot be read', async () => {
    const { svc, calls } = make({}, { capture: undefined })
    await expect(svc.capturePayment({ data: DATA, context: { idempotency_key: 'capt_1' } } as any)).rejects.toThrow(/nothing was charged/)
    expect(calls.some((c) => c.url.endsWith('/capture'))).toBe(false)
  })

  it('refund forwards amount + idempotency key and records it', async () => {
    const { svc, calls } = make({ 'POST /v1/sessions/cspses_1/refund': () => ({ json: { refund_id: 'r1', status: 'succeeded' } }) })
    const out = await svc.refundPayment({ data: DATA, amount: 20, context: { idempotency_key: 'ref_9' } } as any)
    expect(calls.find((c) => c.url.endsWith('/refund'))!.body).toEqual({ amount: '20.00', idempotency_key: 'ref_9' })
    expect(out.data!.refunds).toHaveLength(1)
  })
})

describe('getWebhookActionAndData', () => {
  const OLD = { ...process.env }
  beforeEach(() => {
    process.env.CLICKSHOP_PAYMENTS_URL = URL_
    process.env.CLICKSHOP_PAYMENTS_TOKEN = TOKEN
  })
  afterAll(() => {
    process.env = OLD
  })
  const raw = JSON.stringify({ session_id: SESSION, id: 'cspses_1', status: 'authorized' })
  const rows = { payment_session: { id: SESSION, provider_id: 'pp_clickshop_clickshop', data: DATA } }

  it('a signed nudge for a live session → AUTHORIZED with the service amount', async () => {
    const { svc } = make({ 'GET /v1/sessions/cspses_1': () => ({ json: { id: 'cspses_1', status: 'authorized', amount: '120.00', currency: 'ils' } }) }, rows)
    const out = await svc.getWebhookActionAndData({
      data: JSON.parse(raw),
      rawData: raw,
      headers: { 'x-clickshop-signature': signBody(TOKEN, raw) },
    } as any)
    expect(out.action).toBe('authorized')
    expect((out.data as any).session_id).toBe(SESSION)
  })

  it('a bad signature is ignored without asking the service', async () => {
    const { svc, calls } = make({}, rows)
    const out = await svc.getWebhookActionAndData({
      data: JSON.parse(raw),
      rawData: raw,
      headers: { 'x-clickshop-signature': signBody('csp_wrong', raw) },
    } as any)
    expect(out.action).toBe('not_supported')
    expect(calls).toHaveLength(0)
  })

  it('a nudge for another session id is ignored', async () => {
    const other = JSON.stringify({ session_id: SESSION, id: 'cspses_2', status: 'authorized' })
    const { svc } = make({}, rows)
    const out = await svc.getWebhookActionAndData({
      data: JSON.parse(other),
      rawData: other,
      headers: { 'x-clickshop-signature': signBody(TOKEN, other) },
    } as any)
    expect(out.action).toBe('not_supported')
  })
})
