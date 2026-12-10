// Run: pnpm -C apps/storefront test   (Node's own runner; Node >= 22.18 strips the types)
import { test } from "node:test"
import assert from "node:assert/strict"

import { compareAtAmount } from "../compare-at"

test("compare-at: shown only above the current price", () => {
  assert.equal(compareAtAmount({ compare_at_price: 129 }, "ils", 99), 129)
  assert.equal(compareAtAmount({ compare_at_price: 99 }, "ils", 99), null)
  assert.equal(compareAtAmount({ compare_at_price: 50 }, "ils", 99), null)
  assert.equal(compareAtAmount({ compare_at_price: "129.9" }, "ILS", 99), 129.9)
})

test("compare-at: the currency's own key wins; the bare key only when none is per-currency", () => {
  assert.equal(compareAtAmount({ compare_at_price: 129, compare_at_price_usd: 39 }, "usd", 30), 39)
  // a store with per-currency values: no usd value → nothing, never the default-currency number
  assert.equal(compareAtAmount({ compare_at_price: 129, compare_at_price_ils: 129 }, "usd", 30), null)
  assert.equal(compareAtAmount({ compare_at_price: 129, compare_at_price_ils: 129 }, "ils", 99), 129)
})

test("compare-at: junk is ignored", () => {
  assert.equal(compareAtAmount(null, "ils", 10), null)
  assert.equal(compareAtAmount({ compare_at_price: "abc" }, "ils", 10), null)
  assert.equal(compareAtAmount({ compare_at_price: -5 }, "ils", -10), null)
  assert.equal(compareAtAmount({ compare_at_price: 20 }, null, 10), null)
  assert.equal(compareAtAmount({ compare_at_price: 20 }, "ils", undefined), null)
})

test("hitPriceOf: the /store card shows a compare-at price like a sale", async () => {
  const { hitPriceOf } = await import("../hit-price")
  const v = (amount: number, metadata: Record<string, unknown> | null, sale = false, original = amount) => ({
    metadata,
    calculated_price: { calculated_amount: amount, original_amount: original, currency_code: "ils", calculated_price: { price_list_type: sale ? "sale" : null } },
  })
  const p = (variants: any[]) => hitPriceOf({ id: "prod_1", variants } as any)
  assert.deepEqual(p([v(40, { compare_at_price: 60 }), v(50, null)]), { min: 40, max: 50, original: 60, on_sale: true, currency_code: "ils" })
  assert.equal(p([v(40, null)])!.on_sale, false)
  // a real sale price list wins over metadata
  assert.deepEqual(p([v(30, { compare_at_price: 99 }, true, 45)])!.original, 45)
  assert.equal(p([]), null)
})
