import { type CacheSettings, DEFAULT_CACHE_SETTINGS, normalizeCacheSettings } from "./cache-settings"

/**
 * Keeps the store's cache settings in memory for `ttlMs` (default 30 s), loaded by `fetchRaw` (the raw
 * `clickshop_cache` object from GET /store/clickshop/cache).
 *
 * Fails OPEN: while the backend cannot answer, the last settings that loaded are kept; before any loaded, the
 * defaults (= the store's behaviour before these settings existed). A failure is retried after `retryMs`, not on
 * every request. Pure apart from `fetchRaw` and the clock, so it is tested alone.
 */
export function cacheSettingsLoader(
  fetchRaw: () => Promise<unknown>,
  opts: { ttlMs?: number; retryMs?: number; now?: () => number } = {}
) {
  const ttlMs = opts.ttlMs ?? 30_000
  const retryMs = opts.retryMs ?? 5_000
  const now = opts.now ?? Date.now
  let value: CacheSettings | null = null
  let until = 0
  let inflight: Promise<CacheSettings> | null = null

  const load = async (): Promise<CacheSettings> => {
    try {
      value = normalizeCacheSettings(await fetchRaw())
      until = now() + ttlMs
    } catch {
      until = now() + retryMs
    }
    return value ?? { ...DEFAULT_CACHE_SETTINGS, rules: [] }
  }

  return async function get(): Promise<CacheSettings> {
    if (now() < until) return value ?? { ...DEFAULT_CACHE_SETTINGS, rules: [] }
    if (!inflight) inflight = load().finally(() => (inflight = null))
    return inflight
  }
}

/** The backend path; the response is `{ cache: <raw clickshop_cache metadata or null> }`. */
export const CACHE_SETTINGS_PATH = "/store/clickshop/cache"

/** Reads `{cache}` out of the backend's JSON; throws on anything else so the loader keeps its last value. */
export function rawFromResponse(status: number, json: unknown): unknown {
  if (status !== 200 || !json || typeof json !== "object") throw new Error(`cache settings: HTTP ${status}`)
  return (json as { cache?: unknown }).cache ?? null
}
