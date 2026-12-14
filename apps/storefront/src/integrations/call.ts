import { sseReader } from "@lib/util/sse"

/**
 * Run one of a custom integration's API calls (the recipe's `calls[]`) from page code. The call runs on the store's
 * SERVER: the key stays there, and only the fields the recipe maps (`output`) come back. Never fetch() an outside API
 * from page code — use this.
 *
 *   const r = await callIntegration("custom_ai_search", "search", { q })
 *   if (r.ok) show(r.data.results) else showError(r.reason)
 *
 *   // a streaming call (recipe `stream: "openai" | "anthropic" | "gemini"`): text arrives piece by piece
 *   const r = await callIntegration("custom_ai_chat", "ask", { question }, { onText: (t) => setAnswer((a) => a + t) })
 *   // r.ok → r.data.text is the whole answer
 *
 * Failure reasons: "bad-input", "not-found", "off", "needs-login" (the call uses the shopper's own data — they must be
 * signed in), "rate-limited", "limit-day", "blocked-host", "upstream-error", "upstream-timeout", "too-large",
 * "bad-response", "server-error", "unreachable", "aborted". Your page decides what to show.
 *
 * Call it from a client component. The shopper's cart and sign-in go along by themselves; pass `orderId` for a call
 * that reads one of the signed-in shopper's orders (otherwise their latest order is used).
 */
export type CallResult<T = Record<string, unknown>> = { ok: true; data: T } | { ok: false; reason: string; message: string | null }
export type CallOptions = { onText?: (piece: string) => void; orderId?: string; signal?: AbortSignal }

const KEY = /^custom_[a-z0-9_]{1,33}$/
const CALL = /^[a-z][a-z0-9_]{0,30}$/

export async function callIntegration<T = Record<string, unknown>>(
  key: string,
  call: string,
  input: Record<string, unknown> = {},
  opts: CallOptions = {}
): Promise<CallResult<T>> {
  if (!KEY.test(key) || !CALL.test(call)) return { ok: false, reason: "not-found", message: null }
  let r: Response
  try {
    r = await fetch(`/api/custom-integrations/${key}/${call}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify(opts.orderId ? { input, order_id: opts.orderId } : { input }),
      cache: "no-store",
      signal: opts.signal,
    })
  } catch (e) {
    return { ok: false, reason: isAbort(e) ? "aborted" : "unreachable", message: null }
  }
  const type = r.headers.get("content-type") || ""
  if (r.ok && type.includes("text/event-stream") && r.body) return readStream<T>(r.body, opts)
  const j = (await r.json().catch(() => null)) as { ok?: unknown; data?: unknown; reason?: unknown; message?: unknown } | null
  if (r.ok && j?.ok === true) return { ok: true, data: (j.data ?? {}) as T }
  return {
    ok: false,
    reason: typeof j?.reason === "string" ? j.reason : r.status === 429 ? "rate-limited" : r.status === 404 ? "not-found" : "server-error",
    message: typeof j?.message === "string" ? j.message : null,
  }
}

async function readStream<T>(body: ReadableStream<Uint8Array>, opts: CallOptions): Promise<CallResult<T>> {
  const reader = body.getReader()
  const dec = new TextDecoder()
  const sse = sseReader()
  let text = ""
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      for (const ev of sse.push(dec.decode(value, { stream: true }))) {
        let d: any = null
        try {
          d = JSON.parse(ev.data)
        } catch {
          continue
        }
        if (ev.event === "error") return { ok: false, reason: typeof d?.reason === "string" ? d.reason : "upstream-error", message: typeof d?.message === "string" ? d.message : null }
        if (typeof d?.text === "string" && d.text) {
          text += d.text
          opts.onText?.(d.text)
        }
        if (d?.done === true) return { ok: true, data: { text } as T }
      }
    }
  } catch (e) {
    return { ok: false, reason: isAbort(e) ? "aborted" : "upstream-error", message: null }
  } finally {
    reader.releaseLock?.()
  }
  // the stream ended without "done": keep what came, but say it broke
  return { ok: false, reason: "upstream-error", message: text ? "the answer stopped early" : null }
}

const isAbort = (e: unknown) => (e as { name?: string })?.name === "AbortError"
