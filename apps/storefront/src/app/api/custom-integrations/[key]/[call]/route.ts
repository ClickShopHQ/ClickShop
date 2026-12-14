import { cookies } from "next/headers"
import { NextRequest } from "next/server"

import { medusaBaseUrl, publishableKey } from "@lib/runtime-env"
import { forwardedClientIp } from "@lib/util/client-ip"

/**
 * POST /api/custom-integrations/:key/:call  {input, order_id?}  — what callIntegration() posts to.
 *
 * The shopper's sign-in and cart live in httpOnly cookies the page cannot read, so this same-origin route adds them
 * (Authorization: Bearer <jwt>, cart_id) and forwards to the store's POST /store/custom-integrations/:key/calls/:call.
 * The answer is piped back as it comes (a streaming call's text/event-stream included). The store limits calls per
 * shopper by the address in x-forwarded-for, so it gets the real client address (the last hop the web server added).
 */
export const dynamic = "force-dynamic"

const KEY = /^custom_[a-z0-9_]{1,33}$/
const CALL = /^[a-z][a-z0-9_]{0,30}$/
const MAX_BODY = 32 * 1024

const json = (status: number, reason: string) =>
  new Response(JSON.stringify({ ok: false, reason, message: null }), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } })

export async function POST(req: NextRequest, { params }: { params: Promise<{ key: string; call: string }> }) {
  const { key, call } = await params
  if (!KEY.test(key) || !CALL.test(call)) return json(404, "not-found")

  const raw = await req.text()
  if (raw.length > MAX_BODY) return json(413, "too-large")
  let body: { input?: unknown; order_id?: unknown } = {}
  try {
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return json(400, "bad-input")
  }
  const input = body && typeof body.input === "object" && body.input !== null && !Array.isArray(body.input) ? body.input : {}

  const jar = await cookies()
  const cartId = jar.get("_medusa_cart_id")?.value
  const jwt = jar.get("_medusa_jwt")?.value
  const out: Record<string, unknown> = { input }
  if (cartId) out.cart_id = cartId
  if (typeof body.order_id === "string" && /^[A-Za-z0-9_]{1,80}$/.test(body.order_id)) out.order_id = body.order_id

  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "x-no-compression": "1",
  }
  const pk = publishableKey()
  if (pk) headers["x-publishable-api-key"] = pk
  if (jwt) headers.authorization = `Bearer ${jwt}`
  const ip = forwardedClientIp(req.headers.get("x-forwarded-for"))
  if (ip) headers["x-forwarded-for"] = ip

  let r: Response
  try {
    r = await fetch(`${medusaBaseUrl()}/store/custom-integrations/${key}/calls/${call}`, {
      method: "POST",
      headers,
      body: JSON.stringify(out),
      cache: "no-store",
      signal: req.signal,
    })
  } catch {
    // 424, never 502/503/504: Cloudflare swaps those for its own HTML page and the page would lose the reason
    return json(424, "unreachable")
  }
  const type = r.headers.get("content-type") || "application/json"
  return new Response(r.body, {
    status: r.status,
    headers: {
      "content-type": type,
      "cache-control": "no-store",
      ...(type.includes("text/event-stream") ? { "x-accel-buffering": "no", connection: "keep-alive" } : {}),
    },
  })
}
