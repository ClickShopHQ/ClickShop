// Run: pnpm -C apps/storefront test   (Node's own runner; Node >= 22.18 strips the types)
import { test } from "node:test"
import assert from "node:assert/strict"

import { orderDownloads } from "../order-downloads"

const TOK = "A".repeat(43)

test("keeps only links to the store's own download route", () => {
  const list = [
    { title: "E-book", url: `https://shop.example/hooks/digital/${TOK}`, expires_at: "2027-01-15T10:00:00.000Z", max_downloads: 5 },
    { title: "Evil", url: "javascript:alert(1)" },
    { title: "Other", url: `https://shop.example/hooks/other/${TOK}` },
    { title: "Plain http", url: `http://shop.example/hooks/digital/${TOK}` },
    { title: "Local", url: `http://localhost:9000/hooks/digital/${TOK}?lang=en`, max_downloads: "x" },
    "junk",
  ]
  assert.deepEqual(orderDownloads(list), [
    { title: "E-book", url: `https://shop.example/hooks/digital/${TOK}`, expiresAt: "2027-01-15T10:00:00.000Z", max: 5 },
    { title: "Local", url: `http://localhost:9000/hooks/digital/${TOK}?lang=en`, expiresAt: "", max: 5 },
  ])
  assert.deepEqual(orderDownloads(null), [])
  assert.deepEqual(orderDownloads("x"), [])
})
