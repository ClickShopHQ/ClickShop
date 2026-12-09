import { cached, connectorEnv, ConnectorEnv, normaliseConfig, ServiceConfig } from './lib'

/*
 * HTTP client for the ClickShop payments service. Every call carries `Authorization: Bearer <store token>`.
 * The token is never logged and never put in an error message.
 */

export const CONFIG_TTL_MS = 60_000
const TIMEOUT_MS = 15_000

export class ServiceError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null
  ) {
    super(message)
    this.name = 'ServiceError'
  }

  /** The service refused this store (token revoked or unknown): payments are not available. */
  get unavailable(): boolean {
    return this.status === 401 || this.code === 'unavailable'
  }
}

export type FetchLike = (url: string, init?: any) => Promise<{ status: number; ok: boolean; text(): Promise<string> }>

export class ClickShopPaymentsClient {
  private readonly config_: ReturnType<typeof cached<ServiceConfig>>

  constructor(
    private readonly env: ConnectorEnv,
    private readonly fetch_: FetchLike = (globalThis as any).fetch
  ) {
    this.config_ = cached(() => this.call<any>('GET', '/v1/config').then(normaliseConfig), CONFIG_TTL_MS)
  }

  async call<T = any>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    let res: Awaited<ReturnType<FetchLike>>
    try {
      res = await this.fetch_(`${this.env.url}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${this.env.token}`,
          accept: 'application/json',
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      })
    } catch (e: any) {
      throw new ServiceError(`payments service unreachable (${e?.name === 'AbortError' ? 'timeout' : 'network error'})`, 0, null)
    } finally {
      clearTimeout(timer)
    }
    const text = await res.text().catch(() => '')
    let json: any = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = null
    }
    if (!res.ok) {
      const code = typeof json?.error === 'string' ? json.error : null
      const msg = typeof json?.message === 'string' ? json.message : code ?? `HTTP ${res.status}`
      throw new ServiceError(`payments service: ${msg}`.slice(0, 300), res.status, code)
    }
    return json as T
  }

  /** GET /v1/config, cached for at most 60 s. */
  config(): Promise<ServiceConfig> {
    return this.config_.get()
  }

  clearConfig() {
    this.config_.clear()
  }
}

let shared: { key: string; client: ClickShopPaymentsClient } | null = null

/** One client per process for the env's url+token; null when the connector is not configured. */
export function clientFromEnv(env: Record<string, string | undefined> = process.env): ClickShopPaymentsClient | null {
  const e = connectorEnv(env)
  if (!e) return null
  const key = `${e.url}\n${e.token}`
  if (!shared || shared.key !== key) shared = { key, client: new ClickShopPaymentsClient(e) }
  return shared.client
}
