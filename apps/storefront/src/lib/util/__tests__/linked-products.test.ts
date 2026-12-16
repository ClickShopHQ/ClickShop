// Run: pnpm -C apps/storefront test   (Node's own runner; Node >= 22.18 strips the types)
import { test } from "node:test"
import assert from "node:assert/strict"

import { crossSellIds, linkedIds, pickLinked } from "../linked-products"

const A = "prod_01AAAAAAAA"
const B = "prod_01BBBBBBBB"
const C = "prod_01CCCCCCCC"
const D = "prod_01DDDDDDDD"
const E = "prod_01EEEEEEEE"

test("linkedIds: valid ids only, no repeats, never the product itself", () => {
  assert.deepEqual(linkedIds({ id: A, metadata: { cs_upsells: [B, B, A, "x", 5, C] } }, "cs_upsells"), [B, C])
  assert.deepEqual(linkedIds({ id: A, metadata: { cs_upsells: "B" } }, "cs_upsells"), [])
  assert.deepEqual(linkedIds({ id: A, metadata: null }, "cs_upsells"), [])
  assert.deepEqual(linkedIds(null, "cs_cross_sells"), [])
})

test("crossSellIds: every cart product's picks, in cart order, without what is in the cart", () => {
  const cart = [
    { id: A, metadata: { cs_cross_sells: [C, B] } },
    { id: B, metadata: { cs_cross_sells: [D, C, A] } },
  ]
  assert.deepEqual(crossSellIds(cart), [C, D])
})

test("pickLinked: the picks in the order picked; missing ones skipped", () => {
  const found = [{ id: C }, { id: B }]
  assert.deepEqual(pickLinked([B, D, C], found, [{ id: E }], []), [{ id: B }, { id: C }])
})

test("pickLinked: falls back when nothing picked is there, without repeats or excluded ones, max 4", () => {
  assert.deepEqual(pickLinked([D], [], [{ id: A }, { id: B }, { id: B }, { id: C }], [A]), [{ id: B }, { id: C }])
  const many = [B, C, D, E, "prod_01FFFFFFFF"].map((id) => ({ id }))
  assert.equal(pickLinked([], [], many, []).length, 4)
  assert.equal(pickLinked([B, C, D, E, "prod_01FFFFFFFF"], many, [], [], 2).length, 2)
  assert.deepEqual(pickLinked([A], [{ id: A }], [], [A]), [])
})
