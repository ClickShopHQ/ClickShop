import assert from "node:assert/strict"
import { test } from "node:test"

import {
  cacheBypassReason,
  cookieHeaderWithBypass,
  DEFAULT_CACHE_SETTINGS,
  MAX_RULES,
  MAX_TTL_SECONDS,
  MIN_TTL_SECONDS,
  normalizeCacheSettings,
} from "../../cache-settings"
import { cacheSettingsLoader, rawFromResponse } from "../../cache-settings-loader"

const req = (pathname: string, query: string[] = [], cookies: string[] = []) => ({
  pathname,
  query,
  cookies,
  countryCode: "il",
})

test("no settings = today's behaviour: on, 60 s, query strings cached, no rules", () => {
  for (const raw of [null, undefined, "x", 5, [], {}]) {
    assert.deepEqual(normalizeCacheSettings(raw), { enabled: true, dev_mode: false, dev_mode_until: null, ttl: 60, query_mode: "all", rules: [] })
  }
  assert.equal(cacheBypassReason(normalizeCacheSettings(null), req("/il/products/a", ["utm_source"], ["x"])), null)
})

test("cache time is clamped and rounded", () => {
  assert.equal(normalizeCacheSettings({ ttl: 1 }).ttl, MIN_TTL_SECONDS)
  assert.equal(normalizeCacheSettings({ ttl: 10 ** 9 }).ttl, MAX_TTL_SECONDS)
  assert.equal(normalizeCacheSettings({ ttl: "300" }).ttl, 300)
  assert.equal(normalizeCacheSettings({ ttl: 90.6 }).ttl, 91)
  assert.equal(normalizeCacheSettings({ ttl: "abc" }).ttl, 60)
  assert.equal(normalizeCacheSettings({ ttl: Infinity }).ttl, 60)
})

test("off: every page request skips the cache", () => {
  const s = normalizeCacheSettings({ enabled: false })
  assert.equal(cacheBypassReason(s, req("/il")), "off")
  assert.equal(cacheBypassReason(s, req("/il/products/a")), "off")
})

test("development mode: every page skips the cache until dev_mode_until; the saved settings stay as they are", () => {
  const now = 1_800_000_000_000
  const saved = { enabled: true, ttl: 3600, query_mode: "never", rules: [{ type: "cookie", value: "vip" }] }
  const dev = normalizeCacheSettings({ ...saved, dev_mode: true, dev_mode_until: now + 3 * 3600e3 })
  assert.equal(cacheBypassReason(dev, req("/il"), now), "dev")
  assert.equal(cacheBypassReason(dev, req("/il/products/a"), now + 3 * 3600e3 - 1), "dev")
  // it ends by itself: at / after the end time it counts as off, the saved settings apply again
  assert.equal(cacheBypassReason(dev, req("/il"), now + 3 * 3600e3), null)
  assert.equal(cacheBypassReason(dev, req("/il", ["utm_source"]), now + 4 * 3600e3), "query")
  // no end time / a bad one = not development mode
  assert.equal(normalizeCacheSettings({ dev_mode: true }).dev_mode, false)
  assert.equal(normalizeCacheSettings({ dev_mode: true, dev_mode_until: "soon" }).dev_mode, false)
  assert.equal(cacheBypassReason(normalizeCacheSettings({ dev_mode: true }), req("/il"), now), null)
  const back = normalizeCacheSettings({ ...saved, dev_mode: false, dev_mode_until: now })
  assert.deepEqual(back, { ...normalizeCacheSettings(saved), dev_mode: false, dev_mode_until: null })
  assert.equal(back.ttl, 3600)
  assert.equal(normalizeCacheSettings({ dev_mode: "yes", dev_mode_until: now }).dev_mode, false)
})

test("query never: any query string skips the cache, Next's own _rsc does not", () => {
  const s = normalizeCacheSettings({ query_mode: "never" })
  assert.equal(cacheBypassReason(s, req("/il/products/a", ["utm_source"])), "query")
  assert.equal(cacheBypassReason(s, req("/il/products/a", ["_rsc"])), null)
  assert.equal(cacheBypassReason(s, req("/il/products/a")), null)
  assert.equal(cacheBypassReason(normalizeCacheSettings({ query_mode: "all" }), req("/il", ["utm_source"])), null)
})

test("path rule: matches with or without the country code, by whole segment, case-insensitive", () => {
  const s = normalizeCacheSettings({ rules: [{ type: "path", value: "/products/Sale/" }] })
  assert.equal(cacheBypassReason(s, req("/il/products/sale")), "rule")
  assert.equal(cacheBypassReason(s, req("/il/products/sale/x")), "rule")
  assert.equal(cacheBypassReason(s, req("/products/sale")), "rule")
  assert.equal(cacheBypassReason(s, req("/il/products/salesman")), null)
  assert.equal(cacheBypassReason(s, req("/il/products/other")), null)
  // a rule written with the country code
  const s2 = normalizeCacheSettings({ rules: [{ type: "path", value: "/il/contact" }] })
  assert.equal(cacheBypassReason(s2, req("/il/contact")), "rule")
  // "/" = every page
  assert.equal(cacheBypassReason(normalizeCacheSettings({ rules: [{ type: "path", value: "/" }] }), req("/il")), "rule")
})

test("cookie rule: a request carrying that cookie skips the cache", () => {
  const s = normalizeCacheSettings({ rules: [{ type: "cookie", value: "wholesale" }] })
  assert.equal(cacheBypassReason(s, req("/il", [], ["_medusa_cache_id", "wholesale"])), "rule")
  assert.equal(cacheBypassReason(s, req("/il", [], ["_medusa_cache_id"])), null)
})

test("query rule: a request with that parameter skips the cache, other parameters do not", () => {
  const s = normalizeCacheSettings({ rules: [{ type: "query", value: "preview" }] })
  assert.equal(cacheBypassReason(s, req("/il/products/a", ["preview"])), "rule")
  assert.equal(cacheBypassReason(s, req("/il/products/a", ["utm_source"])), null)
})

test("bad rules are dropped; at most 50; duplicates once", () => {
  const long = "/" + "a".repeat(200)
  const s = normalizeCacheSettings({
    rules: [
      { type: "path", value: "no-slash" },
      { type: "path", value: long },
      { type: "cookie", value: "a b" },
      { type: "query", value: "x\ny" },
      { type: "header", value: "x" },
      { type: "cookie" },
      "junk",
      { type: "cookie", value: "ok" },
      { type: "cookie", value: "ok" },
    ],
  })
  assert.deepEqual(s.rules, [{ type: "cookie", value: "ok" }])
  const many = normalizeCacheSettings({ rules: Array.from({ length: 80 }, (_, i) => ({ type: "query", value: `q${i}` })) })
  assert.equal(many.rules.length, MAX_RULES)
})

test("the bypass cookie: added only to what we send on, a visitor's own is always dropped", () => {
  assert.equal(cookieHeaderWithBypass(null, null), null)
  assert.equal(cookieHeaderWithBypass("a=1; b=2", null), null)
  assert.equal(cookieHeaderWithBypass("a=1; __prerender_bypass=evil", null), "a=1")
  assert.equal(cookieHeaderWithBypass("__prerender_bypass=evil", null), "")
  assert.equal(cookieHeaderWithBypass("a=1; __prerender_bypass=evil", "ID"), "a=1; __prerender_bypass=ID")
  assert.equal(cookieHeaderWithBypass(null, "ID"), "__prerender_bypass=ID")
})

test("fail-open: backend down before any load → defaults; after a load → the last settings kept", async () => {
  let t = 0
  let mode: "down" | "off" = "down"
  let calls = 0
  const get = cacheSettingsLoader(
    async () => {
      calls++
      if (mode === "down") throw new Error("ECONNREFUSED")
      return { enabled: false, ttl: 120 }
    },
    { ttlMs: 30_000, retryMs: 5_000, now: () => t }
  )
  assert.deepEqual(await get(), { ...DEFAULT_CACHE_SETTINGS, rules: [] })
  t += 1_000
  await get()
  assert.equal(calls, 1, "a failure is retried after retryMs, not on every request")
  t += 5_000
  mode = "off"
  assert.equal((await get()).enabled, false)
  mode = "down"
  t += 31_000
  const kept = await get()
  assert.equal(kept.enabled, false)
  assert.equal(kept.ttl, 120)
})

test("rawFromResponse: only a 200 JSON answer counts", () => {
  assert.deepEqual(rawFromResponse(200, { cache: { ttl: 5 } }), { ttl: 5 })
  assert.equal(rawFromResponse(200, { cache: null }), null)
  assert.throws(() => rawFromResponse(500, { cache: {} }))
  assert.throws(() => rawFromResponse(200, null))
})
