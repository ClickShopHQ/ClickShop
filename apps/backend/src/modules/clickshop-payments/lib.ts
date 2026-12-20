import crypto from 'node:crypto'

/*
 * Pure helpers for the ClickShop payments connector — no I/O, unit-tested in __tests__/lib.unit.spec.ts.
 *
 * The connector talks to a ClickShop payments service (CLICKSHOP_PAYMENTS_URL) with the store's own token
 * (CLICKSHOP_PAYMENTS_TOKEN). The service runs the card processor; the store never holds processor keys.
 */

export const PROVIDER_IDENTIFIER = 'clickshop'
/** Medusa's id for the provider: `pp_<identifier>_<id>`. */
export const PROVIDER_ID = 'pp_clickshop_clickshop'
export const SIGNATURE_HEADER = 'x-clickshop-signature'
/** How far a signed request's timestamp may be from now. */
export const SIGNATURE_TOLERANCE_SECONDS = 300
const CALLBACK_KEY_LABEL = 'clickshop-payments/store-callback'

export type ConnectorEnv = { url: string; token: string }

/** The connector's settings from the environment, or null when it is not configured (the store runs without it). */
export function connectorEnv(env: Record<string, string | undefined> = process.env): ConnectorEnv | null {
  const url = (env.CLICKSHOP_PAYMENTS_URL || '').trim().replace(/\/+$/, '')
  const token = (env.CLICKSHOP_PAYMENTS_TOKEN || '').trim()
  if (!url || !token) return null
  return { url, token }
}

/** The key the service signs its calls to this store with: HMAC-SHA256(token, label). Never the token itself. */
export function callbackKey(token: string): Buffer {
  return crypto.createHmac('sha256', token).update(CALLBACK_KEY_LABEL).digest()
}

/** `t=<unix>,v1=<hex>` for a body — what the service sends. Used by the tests and by local tools. */
export function signBody(token: string, rawBody: string | Buffer, t: number = Math.floor(Date.now() / 1000)): string {
  const mac = crypto.createHmac('sha256', callbackKey(token)).update(`${t}.`).update(rawBody).digest('hex')
  return `t=${t},v1=${mac}`
}

function headerValue(headers: Record<string, unknown> | undefined, name: string): string {
  if (!headers) return ''
  const lower = name.toLowerCase()
  let v: unknown = headers[name] ?? headers[lower]
  if (v === undefined) {
    for (const [k, val] of Object.entries(headers)) {
      if (k.toLowerCase() === lower) {
        v = val
        break
      }
    }
  }
  return Array.isArray(v) ? String(v[0] ?? '') : v === undefined || v === null ? '' : String(v)
}

/**
 * True only when `X-ClickShop-Signature` is a valid signature of the RAW body (bytes as received — re-serialised
 * JSON would differ) by this store's token, made within SIGNATURE_TOLERANCE_SECONDS of now.
 */
export function verifySignature(
  rawBody: string | Buffer | undefined | null,
  headers: Record<string, unknown> | undefined,
  token: string,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  if (rawBody === undefined || rawBody === null || !token) return false
  const sig = headerValue(headers, SIGNATURE_HEADER)
  if (!sig) return false
  let t: number | null = null
  const given: string[] = []
  for (const part of sig.split(',')) {
    const [k, ...rest] = part.trim().split('=')
    const v = rest.join('=')
    if (k === 't' && /^\d{1,12}$/.test(v)) t = Number(v)
    if (k === 'v1' && /^[0-9a-f]{64}$/i.test(v)) given.push(v.toLowerCase())
  }
  if (t === null || !given.length) return false
  if (Math.abs(nowSeconds - t) > SIGNATURE_TOLERANCE_SECONDS) return false
  const expected = Buffer.from(
    crypto.createHmac('sha256', callbackKey(token)).update(`${t}.`).update(rawBody).digest('hex'),
    'utf8'
  )
  return given.some((g) => {
    const b = Buffer.from(g, 'utf8')
    return b.length === expected.length && crypto.timingSafeEqual(b, expected)
  })
}

export type ServiceStatus = 'pending' | 'authorized' | 'captured' | 'canceled' | 'failed' | 'given_back'
/** Medusa's PaymentSessionStatus values (kept as strings so this file needs no Medusa import). */
export type MedusaStatus = 'pending' | 'authorized' | 'captured' | 'canceled' | 'error' | 'requires_more'

/** The service's session status → Medusa's. Anything unknown is "pending" (never a paid state by guess). */
export function toMedusaStatus(status: unknown): MedusaStatus {
  switch (status) {
    case 'authorized':
      return 'authorized'
    case 'captured':
      return 'captured'
    case 'canceled':
      return 'canceled'
    case 'failed':
    case 'given_back':
      return 'error'
    default:
      return 'pending'
  }
}

/** Amounts are decimal strings in major units ("19.90"), as the service takes them. */
export function toAmountString(amount: unknown): string {
  const n = typeof amount === 'number' ? amount : Number(String(amount))
  if (!Number.isFinite(n) || n <= 0) throw new Error(`invalid amount ${String(amount)}`)
  return (Math.round(n * 100) / 100).toFixed(2)
}

export function sameAmount(a: unknown, b: unknown): boolean {
  const x = Number(a)
  const y = Number(b)
  return Number.isFinite(x) && Number.isFinite(y) && Math.round(x * 100) === Math.round(y * 100)
}

/**
 * The amount of one Medusa capture, from its `capture` row (Medusa passes the provider only the capture's id, as
 * the idempotency key). Prefers raw_amount.value (exact), falls back to amount.
 */
export function captureRowAmount(row: { amount?: unknown; raw_amount?: any } | undefined | null): number | null {
  if (!row) return null
  const raw = row.raw_amount && typeof row.raw_amount === 'object' ? row.raw_amount.value : undefined
  const n = Number(raw ?? row.amount)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}

export function safeCartId(v: unknown): string | undefined {
  return typeof v === 'string' && /^cart_[0-9A-Za-z]{10,40}$/.test(v) ? v : undefined
}

export function safeCountryCode(v: unknown): string | undefined {
  return typeof v === 'string' && /^[a-z]{2}$/.test(v) ? v : undefined
}

/** A redirect the buyer may be sent to: an absolute https URL with no credentials. */
export function safeRedirectUrl(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  try {
    const u = new URL(v)
    return u.protocol === 'https:' && !u.username && !u.password ? u.toString() : undefined
  } catch {
    return undefined
  }
}

/**
 * The store's public origin, where the buyer comes back to and where the service calls this store. Read from
 * STORE_BASE_URL or MEDUSA_BACKEND_URL (same origin: the storefront and the backend's /hooks share one domain).
 * Refuses anything that is not an absolute https origin (plain http only for localhost outside production).
 */
export function publicBaseUrl(env: Record<string, string | undefined> = process.env): string {
  const raw = (env.STORE_BASE_URL || env.MEDUSA_BACKEND_URL || '').trim()
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    throw new Error('the store has no public URL (STORE_BASE_URL / MEDUSA_BACKEND_URL)')
  }
  const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1'
  const okProto = u.protocol === 'https:' || (u.protocol === 'http:' && local && env.NODE_ENV !== 'production')
  if (!okProto || (local && env.NODE_ENV === 'production') || u.username || u.password) {
    throw new Error(`the store's public URL is not usable for payments (${u.protocol}//${u.hostname})`)
  }
  return u.origin
}

export type ServiceConfig = {
  enabled: boolean
  processor: string | null
  test_mode: boolean
  title: { he?: string; en?: string }
  currencies: string[]
}

/** A config answer, normalised: anything malformed reads as "not enabled". */
export function normaliseConfig(raw: any): ServiceConfig {
  const currencies = Array.isArray(raw?.currencies)
    ? raw.currencies.filter((c: unknown) => typeof c === 'string').map((c: string) => c.toLowerCase())
    : []
  return {
    enabled: raw?.enabled === true,
    processor: typeof raw?.processor === 'string' ? raw.processor : null,
    test_mode: raw?.test_mode === true,
    title: raw?.title && typeof raw.title === 'object' ? { he: raw.title.he, en: raw.title.en } : {},
    currencies,
  }
}

/**
 * Caches one value for `ttlMs` (the service's config: at most 60 s, so a change in the service shows within a
 * minute). Concurrent callers share one fetch. A failed fetch is not cached. `clear()` forgets the value AND any
 * fetch already on its way: an answer that left before the clear can be the old one, so it is neither shared nor kept.
 */
export function cached<T>(fetcher: () => Promise<T>, ttlMs: number, now: () => number = Date.now) {
  let value: { v: T; at: number } | null = null
  let inflight: Promise<T> | null = null
  let generation = 0
  const get = async (): Promise<T> => {
    if (value && now() - value.at < ttlMs) return value.v
    if (inflight) return inflight
    const gen = generation
    const p: Promise<T> = fetcher()
      .then((v) => {
        if (gen === generation) value = { v, at: now() }
        return v
      })
      .finally(() => {
        if (inflight === p) inflight = null
      })
    inflight = p
    return p
  }
  const clear = () => {
    generation++
    value = null
    inflight = null
  }
  return { get, clear }
}
