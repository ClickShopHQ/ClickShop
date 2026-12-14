// Run: pnpm -C apps/storefront test   (Node's own runner; Node >= 22.18 strips the types)
import { test } from "node:test"
import assert from "node:assert/strict"

import { sseReader } from "../sse"
import { forwardedClientIp } from "../client-ip"

test("sse: events split across chunks, CRLF, comments, named events", () => {
  const r = sseReader()
  assert.deepEqual(r.push('data: {"text":"Hel'), [])
  assert.deepEqual(r.push('lo"}\n\n: keep-alive\n\ndata: {"text":" world"}\r\n\r\n'), [
    { event: "message", data: '{"text":"Hello"}' },
    { event: "message", data: '{"text":" world"}' },
  ])
  assert.deepEqual(r.push('event: error\ndata: {"reason":"upstream-timeout"}\n\ndata: {"done":true}\n\n'), [
    { event: "error", data: '{"reason":"upstream-timeout"}' },
    { event: "message", data: '{"done":true}' },
  ])
  // multi-line data joins with \n; an unfinished event waits
  assert.deepEqual(r.push("data: a\ndata: b\n\ndata: c"), [{ event: "message", data: "a\nb" }])
  assert.deepEqual(r.push("\n\n"), [{ event: "message", data: "c" }])
})

test("client ip: the last X-Forwarded-For hop only", () => {
  assert.equal(forwardedClientIp("127.0.0.1"), "127.0.0.1")
  assert.equal(forwardedClientIp("0.0.0.0, 127.0.0.1"), "127.0.0.1") // a made-up first hop is ignored
  assert.equal(forwardedClientIp("127.0.0.1, 0.0.0.0"), "0.0.0.0")
  assert.equal(forwardedClientIp("2001:db8::1"), "2001:db8::1")
  assert.equal(forwardedClientIp(null), null)
  assert.equal(forwardedClientIp(""), null)
  assert.equal(forwardedClientIp("evil, <script>"), null)
  assert.equal(forwardedClientIp("aa"), null)
})
