import crypto from 'node:crypto'
import {
  cached,
  callbackKey,
  connectorEnv,
  normaliseConfig,
  publicBaseUrl,
  safeRedirectUrl,
  signBody,
  toAmountString,
  toMedusaStatus,
  verifySignature,
} from '../lib'

const TOKEN = 'csp_test-token-not-a-secret'

describe('signature', () => {
  const body = '{"session_id":"payses_01ABCDEFGHJK","id":"cspses_1","status":"authorized"}'
  const now = 1_800_000_000

  it('key = HMAC-SHA256(token, label), never the token', () => {
    const k = callbackKey(TOKEN)
    expect(k.equals(crypto.createHmac('sha256', TOKEN).update('clickshop-payments/store-callback').digest())).toBe(true)
  })

  it('accepts a signature made by the same token over the raw body', () => {
    const sig = signBody(TOKEN, body, now)
    const mac = crypto.createHmac('sha256', callbackKey(TOKEN)).update(`${now}.${body}`).digest('hex')
    expect(sig).toBe(`t=${now},v1=${mac}`)
    expect(verifySignature(body, { 'X-ClickShop-Signature': sig }, TOKEN, now)).toBe(true)
    expect(verifySignature(Buffer.from(body), { 'x-clickshop-signature': [sig] }, TOKEN, now + 300)).toBe(true)
  })

  it('refuses another token, a changed body, a missing header or a re-serialised body', () => {
    const sig = signBody(TOKEN, body, now)
    expect(verifySignature(body, { 'x-clickshop-signature': sig }, 'csp_other', now)).toBe(false)
    expect(verifySignature(body.replace('authorized', 'captured'), { 'x-clickshop-signature': sig }, TOKEN, now)).toBe(false)
    expect(verifySignature(body, {}, TOKEN, now)).toBe(false)
    expect(verifySignature(undefined, { 'x-clickshop-signature': sig }, TOKEN, now)).toBe(false)
    expect(verifySignature(JSON.stringify(JSON.parse(body), null, 1), { 'x-clickshop-signature': sig }, TOKEN, now)).toBe(false)
  })

  it('refuses a timestamp more than 300 s away, either way', () => {
    const sig = signBody(TOKEN, body, now)
    expect(verifySignature(body, { 'x-clickshop-signature': sig }, TOKEN, now + 301)).toBe(false)
    expect(verifySignature(body, { 'x-clickshop-signature': sig }, TOKEN, now - 301)).toBe(false)
  })

  it('refuses a malformed header and an empty token', () => {
    expect(verifySignature(body, { 'x-clickshop-signature': 'v1=abc' }, TOKEN, now)).toBe(false)
    expect(verifySignature(body, { 'x-clickshop-signature': `t=${now}` }, TOKEN, now)).toBe(false)
    expect(verifySignature(body, { 'x-clickshop-signature': signBody('', body, now) }, '', now)).toBe(false)
  })
})

describe('status mapping', () => {
  it.each([
    ['pending', 'pending'],
    ['authorized', 'authorized'],
    ['captured', 'captured'],
    ['canceled', 'canceled'],
    ['failed', 'error'],
    ['given_back', 'error'],
    ['paid', 'pending'],
    [undefined, 'pending'],
  ])('%s → %s', (s, m) => expect(toMedusaStatus(s)).toBe(m))
})

describe('helpers', () => {
  it('connectorEnv needs both url and token', () => {
    expect(connectorEnv({})).toBeNull()
    expect(connectorEnv({ CLICKSHOP_PAYMENTS_URL: 'https://pay.example.test/' })).toBeNull()
    expect(connectorEnv({ CLICKSHOP_PAYMENTS_URL: 'https://pay.example.test/', CLICKSHOP_PAYMENTS_TOKEN: 't' })).toEqual({
      url: 'https://pay.example.test',
      token: 't',
    })
  })

  it('amounts are 2-decimal strings, positive only', () => {
    expect(toAmountString(19.9)).toBe('19.90')
    expect(toAmountString('12.345')).toBe('12.35')
    expect(() => toAmountString(0)).toThrow()
    expect(() => toAmountString('x')).toThrow()
  })

  it('only https redirects without credentials', () => {
    expect(safeRedirectUrl('https://pay.example.test/p/1')).toBe('https://pay.example.test/p/1')
    expect(safeRedirectUrl('http://pay.example.test/p/1')).toBeUndefined()
    expect(safeRedirectUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeRedirectUrl('https://u:p@pay.example.test/')).toBeUndefined()
  })

  it('publicBaseUrl refuses loopback in production', () => {
    expect(publicBaseUrl({ STORE_BASE_URL: 'https://shop.example.test/x' })).toBe('https://shop.example.test')
    expect(() => publicBaseUrl({ MEDUSA_BACKEND_URL: 'http://localhost:9000', NODE_ENV: 'production' })).toThrow()
    expect(publicBaseUrl({ MEDUSA_BACKEND_URL: 'http://localhost:9000', NODE_ENV: 'development' })).toBe('http://localhost:9000')
  })

  it('a malformed config reads as disabled', () => {
    expect(normaliseConfig(null).enabled).toBe(false)
    expect(normaliseConfig({ enabled: 'yes' }).enabled).toBe(false)
    expect(normaliseConfig({ enabled: true, currencies: ['ILS', 3] })).toMatchObject({ enabled: true, currencies: ['ils'] })
  })
})

describe('config cache', () => {
  it('fetches once within the TTL, again after it, and shares a fetch in flight', async () => {
    let t = 0
    let calls = 0
    const c = cached(async () => ++calls, 60_000, () => t)
    const [a, b] = await Promise.all([c.get(), c.get()])
    expect([a, b, calls]).toEqual([1, 1, 1])
    t = 59_999
    expect(await c.get()).toBe(1)
    t = 60_000
    expect(await c.get()).toBe(2)
  })

  it('does not cache a failure', async () => {
    let calls = 0
    const c = cached(async () => {
      calls++
      if (calls === 1) throw new Error('down')
      return 'ok'
    }, 60_000)
    await expect(c.get()).rejects.toThrow('down')
    expect(await c.get()).toBe('ok')
  })

  it('clear() also drops a fetch already in flight: its (possibly old) answer is neither shared nor kept', async () => {
    const answers = ['old', 'new']
    const resolvers: ((v: string) => void)[] = []
    let calls = 0
    const c = cached(
      () =>
        new Promise<string>((resolve) => {
          const v = answers[calls++]
          resolvers.push(() => resolve(v))
        }),
      60_000
    )
    const before = c.get() // started before the owner's save
    c.clear() // the save
    const after = c.get() // must start its own fetch, not join the old one
    expect(calls).toBe(2)
    resolvers[0]('')
    resolvers[1]('')
    expect(await before).toBe('old')
    expect(await after).toBe('new')
    // the old answer was not cached over the new one
    expect(await c.get()).toBe('new')
    expect(calls).toBe(2)
  })

  it('an old fetch finishing AFTER the new one does not overwrite the cache', async () => {
    const resolvers: ((v: string) => void)[] = []
    let calls = 0
    const c = cached(() => new Promise<string>((resolve) => resolvers.push(resolve) && calls++), 60_000)
    const before = c.get()
    c.clear()
    const after = c.get()
    resolvers[1]('new')
    expect(await after).toBe('new')
    resolvers[0]('old')
    expect(await before).toBe('old')
    expect(await c.get()).toBe('new')
    expect(calls).toBe(2)
  })
})
