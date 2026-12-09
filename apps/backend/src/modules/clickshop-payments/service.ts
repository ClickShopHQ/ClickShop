import {
  AbstractPaymentProvider,
  BigNumber,
  ContainerRegistrationKeys,
  MedusaError,
  PaymentActions,
  PaymentSessionStatus,
} from '@medusajs/framework/utils'
import type {
  AuthorizePaymentInput,
  AuthorizePaymentOutput,
  CancelPaymentInput,
  CancelPaymentOutput,
  CapturePaymentInput,
  CapturePaymentOutput,
  DeletePaymentInput,
  DeletePaymentOutput,
  GetPaymentStatusInput,
  GetPaymentStatusOutput,
  InitiatePaymentInput,
  InitiatePaymentOutput,
  Logger,
  ProviderWebhookPayload,
  RefundPaymentInput,
  RefundPaymentOutput,
  RetrievePaymentInput,
  RetrievePaymentOutput,
  UpdatePaymentInput,
  UpdatePaymentOutput,
  WebhookActionResult,
} from '@medusajs/framework/types'
import { ClickShopPaymentsClient, clientFromEnv, ServiceError } from './client'
import {
  captureRowAmount,
  connectorEnv,
  PROVIDER_IDENTIFIER,
  publicBaseUrl,
  safeCartId,
  safeCountryCode,
  safeRedirectUrl,
  sameAmount,
  toAmountString,
  toMedusaStatus,
  verifySignature,
} from './lib'

/*
 * ClickShop payments (`pp_clickshop_clickshop`): card payments run by a ClickShop payments service.
 *
 * The store holds no processor keys. It holds one token (CLICKSHOP_PAYMENTS_TOKEN) for the service at
 * CLICKSHOP_PAYMENTS_URL, and the service runs the processor the store owner picked there.
 *
 * Flow: initiatePayment asks the service for a payment page for the exact cart total (POST /v1/sessions) → the
 * storefront sends the buyer to `data.redirect_url` → the service sends them back to /api/payment-return
 * → the storefront completes the cart → authorizePayment asks the service (GET /v1/sessions/:id) whether THIS session
 * was paid, in full, in this currency. The URL proves nothing; only the service's answer does. The service also calls
 * this store's payment webhook (signed) when the buyer never comes back.
 */

type Data = Record<string, any>

const PENDING_ATTEMPTS = 3
const PENDING_RETRY_MS = 1500

function numeric(amount: unknown): number {
  return Number(new BigNumber(amount as any).numeric)
}

function medusaStatus(s: unknown): PaymentSessionStatus {
  return toMedusaStatus(s) as PaymentSessionStatus
}

class ClickShopPaymentsProviderService extends AbstractPaymentProvider<Record<string, unknown>> {
  static identifier = PROVIDER_IDENTIFIER

  protected logger_: Logger
  protected pg_: any
  /** Tests inject a client; otherwise one per process from the environment. */
  protected client_: ClickShopPaymentsClient | null
  protected sleep_: (ms: number) => Promise<void>

  constructor(cradle: Record<string, unknown>, options: Record<string, unknown> = {}) {
    super(cradle, options)
    this.logger_ = cradle.logger as Logger
    this.pg_ = cradle[ContainerRegistrationKeys.PG_CONNECTION]
    this.client_ = (options.client as ClickShopPaymentsClient | undefined) ?? null
    this.sleep_ = (options.sleep as any) ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)))
  }

  private client(): ClickShopPaymentsClient {
    const c = this.client_ ?? clientFromEnv()
    if (!c) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, 'ClickShop payments are not configured for this store')
    return c
  }

  /** Every service call goes through here: a refused token reads as "payments unavailable", nothing more. */
  private async call<T = any>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    try {
      return await this.client().call<T>(method, path, body)
    } catch (e) {
      if (e instanceof ServiceError && e.unavailable) {
        throw new MedusaError(MedusaError.Types.NOT_ALLOWED, 'Card payments are unavailable for this store right now')
      }
      if (e instanceof ServiceError) throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, e.message)
      throw e
    }
  }

  private sessionId(input: { data?: Data; context?: { idempotency_key?: string } }): string {
    const id = input.data?.session_id ?? input.context?.idempotency_key
    if (!id || typeof id !== 'string') throw new MedusaError(MedusaError.Types.INVALID_DATA, 'ClickShop payments: no payment session id')
    return id
  }

  private returnUrl(country?: string): string {
    let base: string
    try {
      base = publicBaseUrl(process.env)
    } catch (e: any) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `ClickShop payments: ${e?.message}`)
    }
    const q = new URLSearchParams({ provider: 'clickshop' })
    if (country) q.set('country_code', country)
    return `${base}/api/payment-return?${q}`
  }

  /** Asks the service for a payment page. Idempotent there on session_id + amount. */
  private async openSession(amountIn: unknown, currencyIn: string, data: Data, sessionId: string, customer?: any): Promise<Data> {
    const config = await this.client().config().catch((e) => {
      if (e instanceof ServiceError && e.unavailable) return null
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `ClickShop payments: ${e?.message ?? e}`)
    })
    if (!config || !config.enabled) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, 'Card payments are unavailable for this store right now')
    }
    const currency = String(currencyIn).toLowerCase()
    if (config.currencies.length && !config.currencies.includes('*') && !config.currencies.includes(currency)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `Card payments do not take ${currency.toUpperCase()} in this store`)
    }
    const amount = toAmountString(numeric(amountIn))
    const cartId = safeCartId(data.cart_id)
    const country = safeCountryCode(data.country_code)
    const lang = data.lang === 'he' ? 'he' : 'en'
    const email = customer?.email ?? (typeof data.email === 'string' ? data.email : undefined)
    const body: Data = {
      session_id: sessionId,
      cart_id: cartId ?? null,
      amount,
      currency,
      capture: 'auto',
      country_code: country ?? null,
      lang,
      return_url: this.returnUrl(country),
    }
    if (email && /^[^\s@]+@[^\s@]+$/.test(email)) {
      const name = [customer?.first_name, customer?.last_name].filter(Boolean).join(' ')
      body.customer = { email, ...(name ? { name } : {}), ...(customer?.phone ? { phone: String(customer.phone) } : {}) }
    }
    const res = await this.call<any>('POST', '/v1/sessions', body)
    const redirect = safeRedirectUrl(res?.redirect_url)
    if (!res?.id || !redirect) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, 'ClickShop payments returned no payment page')
    }
    return {
      id: String(res.id),
      redirect_url: redirect,
      amount,
      currency,
      session_id: sessionId,
      cart_id: cartId,
      country_code: country,
      lang,
      test_mode: !!config.test_mode,
    }
  }

  async initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentOutput> {
    const sessionId = this.sessionId(input)
    const data = await this.openSession(input.amount, input.currency_code, input.data ?? {}, sessionId, input.context?.customer)
    return { id: data.id, data, status: PaymentSessionStatus.PENDING }
  }

  /** The cart total changed: ask again for the new amount (the service supersedes the old page). */
  async updatePayment(input: UpdatePaymentInput): Promise<UpdatePaymentOutput> {
    const data: Data = input.data ?? {}
    const sessionId = this.sessionId(input)
    if (
      data.id &&
      sameAmount(data.amount, numeric(input.amount)) &&
      String(input.currency_code).toLowerCase() === String(data.currency ?? '').toLowerCase()
    ) {
      return { data, status: PaymentSessionStatus.PENDING }
    }
    const fresh = await this.openSession(input.amount, input.currency_code, data, sessionId, input.context?.customer)
    return { data: { ...data, ...fresh }, status: PaymentSessionStatus.PENDING }
  }

  /** The service's view of the session, checked against what this store asked for. */
  private async readSession(data: Data): Promise<{ status: PaymentSessionStatus; remote: Data; mismatch?: string }> {
    const remote = await this.call<Data>('GET', `/v1/sessions/${encodeURIComponent(String(data.id))}`)
    if (!remote || String(remote.id) !== String(data.id)) {
      return { status: PaymentSessionStatus.ERROR, remote: remote ?? {}, mismatch: 'the service answered for another session' }
    }
    const status = medusaStatus(remote.status)
    if (status === PaymentSessionStatus.AUTHORIZED || status === PaymentSessionStatus.CAPTURED) {
      if (!sameAmount(remote.amount, data.amount)) {
        return { status: PaymentSessionStatus.ERROR, remote, mismatch: `amount ${remote.amount} != ${data.amount}` }
      }
      if (String(remote.currency ?? '').toLowerCase() !== String(data.currency ?? '').toLowerCase()) {
        return { status: PaymentSessionStatus.ERROR, remote, mismatch: `currency ${remote.currency} != ${data.currency}` }
      }
    }
    return { status, remote }
  }

  private merge(data: Data, remote: Data): Data {
    return {
      ...data,
      status: remote.status,
      processor: remote.processor ?? data.processor,
      processor_ref: remote.processor_ref ?? data.processor_ref,
      card_last4: remote.card?.last4 ?? data.card_last4,
      test_mode: remote.test_mode ?? data.test_mode,
    }
  }

  async authorizePayment(input: AuthorizePaymentInput): Promise<AuthorizePaymentOutput> {
    const data: Data = input.data ?? {}
    if (!data.id) return { data, status: PaymentSessionStatus.ERROR }
    let read = await this.readSession(data)
    // The buyer can be back before the processor has told the service. Ask again for a few seconds.
    for (let attempt = 1; attempt < PENDING_ATTEMPTS && read.status === PaymentSessionStatus.PENDING; attempt++) {
      await this.sleep_(PENDING_RETRY_MS)
      read = await this.readSession(data)
    }
    if (read.mismatch) {
      this.logger_.warn(`ClickShop payments: session ${data.id} not accepted: ${read.mismatch}`)
      return { data: { ...data, last_error: read.mismatch }, status: PaymentSessionStatus.ERROR }
    }
    const next = this.merge(data, read.remote)
    if (read.status === PaymentSessionStatus.AUTHORIZED || read.status === PaymentSessionStatus.CAPTURED) {
      return { data: { ...next, verified_at: new Date().toISOString() }, status: read.status }
    }
    return { data: next, status: read.status }
  }

  /**
   * Charge a hold, from the admin. Medusa passes no amount — only the capture's id as the idempotency key — so the
   * amount is read from that `capture` row: exactly what the admin asked for, never the whole hold.
   */
  async capturePayment(input: CapturePaymentInput): Promise<CapturePaymentOutput> {
    const data: Data = input.data ?? {}
    if (!data.id) throw new MedusaError(MedusaError.Types.INVALID_DATA, 'ClickShop payments: no session to capture')
    const captureId = input.context?.idempotency_key
    if (!captureId) throw new MedusaError(MedusaError.Types.INVALID_DATA, 'ClickShop payments: no capture id')
    const row = await this.pg_('capture').select('amount', 'raw_amount').where({ id: captureId }).whereNull('deleted_at').first()
    const amount = captureRowAmount(row)
    if (amount === null) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, 'ClickShop payments: could not read the amount to charge — nothing was charged')
    }
    const remote = await this.call<Data>('POST', `/v1/sessions/${encodeURIComponent(String(data.id))}/capture`, {
      amount: toAmountString(amount),
      idempotency_key: captureId,
    })
    if (medusaStatus(remote?.status) !== PaymentSessionStatus.CAPTURED) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, 'ClickShop payments: the charge was not approved')
    }
    const captures = [...(Array.isArray(data.captures) ? data.captures : []), { id: captureId, amount: toAmountString(amount) }]
    return { data: { ...this.merge(data, remote), captures, captured_at: new Date().toISOString() } }
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentOutput> {
    const data: Data = input.data ?? {}
    if (!data.id) throw new MedusaError(MedusaError.Types.INVALID_DATA, 'ClickShop payments: no session to refund')
    const amount = toAmountString(numeric(input.amount))
    // Medusa's refund id when it gives one; otherwise a key for this exact amount after the refunds already made.
    const prior = Array.isArray(data.refunds) ? data.refunds : []
    const key = input.context?.idempotency_key || `${data.id}:refund:${prior.length + 1}:${amount}`
    const res = await this.call<Data>('POST', `/v1/sessions/${encodeURIComponent(String(data.id))}/refund`, {
      amount,
      idempotency_key: key,
    })
    if (res?.status === 'failed' || !res?.refund_id) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, 'ClickShop payments: the refund was not approved')
    }
    const refunds = [...prior, { id: String(res.refund_id), amount, status: res.status ?? null, idempotency_key: key, at: new Date().toISOString() }]
    return { data: { ...data, refunds } }
  }

  /** The hold is released, or what was charged is given back — at most once; the service enforces that. */
  async cancelPayment(input: CancelPaymentInput): Promise<CancelPaymentOutput> {
    const data: Data = input.data ?? {}
    if (!data.id || data.cancelled_at) return { data }
    const remote = await this.call<Data>('POST', `/v1/sessions/${encodeURIComponent(String(data.id))}/cancel`, {})
    const status = medusaStatus(remote?.status)
    if (status !== PaymentSessionStatus.CANCELED && status !== PaymentSessionStatus.ERROR) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, 'ClickShop payments: the payment could not be cancelled')
    }
    return { data: { ...this.merge(data, remote), cancelled_at: new Date().toISOString() } }
  }

  /**
   * The session is dropped (the buyer switched method or the cart changed). Nothing to do here: the service's
   * reconcile asks this store whether the session still exists (/hooks/clickshop-payments/session-exists) and gives back
   * money a dropped session took.
   */
  async deletePayment(input: DeletePaymentInput): Promise<DeletePaymentOutput> {
    return { data: input.data ?? {} }
  }

  async getPaymentStatus(input: GetPaymentStatusInput): Promise<GetPaymentStatusOutput> {
    const data: Data = input.data ?? {}
    if (data.cancelled_at) return { status: PaymentSessionStatus.CANCELED, data }
    if (!data.id) return { status: PaymentSessionStatus.PENDING, data }
    const read = await this.readSession(data)
    return { status: read.status, data: this.merge(data, read.remote) }
  }

  async retrievePayment(input: RetrievePaymentInput): Promise<RetrievePaymentOutput> {
    const data: Data = input.data ?? {}
    if (!data.id) return { data }
    const read = await this.readSession(data)
    return { data: this.merge(data, read.remote) }
  }

  /**
   * POST /hooks/payment/clickshop_clickshop — the service, signed with this store's key. Even a valid signature is
   * only a nudge: the session is read again from the service and must belong to a live payment session here.
   */
  async getWebhookActionAndData(payload: ProviderWebhookPayload['payload']): Promise<WebhookActionResult> {
    const ignore = { action: PaymentActions.NOT_SUPPORTED }
    const env = connectorEnv()
    if (!env) return ignore
    if (!verifySignature(payload.rawData as any, payload.headers as any, env.token)) {
      this.logger_.warn('ClickShop payments: webhook with a bad or missing signature — ignored')
      return ignore
    }
    const body: Data = (payload.data as Data) ?? {}
    const sessionId = typeof body.session_id === 'string' ? body.session_id : ''
    const remoteId = typeof body.id === 'string' ? body.id : ''
    if (!sessionId.startsWith('payses_') || !remoteId) return ignore

    const session = await this.pg_('payment_session')
      .select('id', 'data', 'provider_id')
      .where({ id: sessionId })
      .whereNull('deleted_at')
      .first()
    if (!session || session.provider_id !== `pp_${PROVIDER_IDENTIFIER}_${PROVIDER_IDENTIFIER}`) return ignore
    const data: Data = (typeof session.data === 'string' ? JSON.parse(session.data) : session.data) ?? {}
    if (String(data.id) !== remoteId) return ignore

    const read = await this.readSession(data)
    if (read.mismatch) {
      this.logger_.warn(`ClickShop payments: webhook for session ${sessionId} not accepted: ${read.mismatch}`)
      return ignore
    }
    const amount = new BigNumber(Number(read.remote.amount))
    if (read.status === PaymentSessionStatus.CAPTURED) return { action: PaymentActions.SUCCESSFUL, data: { session_id: sessionId, amount } }
    if (read.status === PaymentSessionStatus.AUTHORIZED) return { action: PaymentActions.AUTHORIZED, data: { session_id: sessionId, amount } }
    return ignore
  }
}

export default ClickShopPaymentsProviderService
