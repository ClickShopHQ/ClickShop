// Run: pnpm -C apps/storefront test   (Node's own runner; Node >= 22.18 strips the types)
import { test } from "node:test"
import assert from "node:assert/strict"

import { cartNeedsShipping, shippingDone } from "../needs-shipping"

test("a cart needs shipping unless every line says it does not", () => {
  assert.equal(cartNeedsShipping({ items: [{ requires_shipping: false }, { requires_shipping: false }] }), false)
  assert.equal(cartNeedsShipping({ items: [{ requires_shipping: false }, { requires_shipping: true }] }), true)
  assert.equal(cartNeedsShipping({ items: [{}] }), true)
  assert.equal(cartNeedsShipping({ items: [] }), true)
  assert.equal(cartNeedsShipping(null), true)
})

test("the delivery step is done with a method, or with nothing to deliver", () => {
  assert.equal(shippingDone({ items: [{ requires_shipping: false }], shipping_methods: [] }), true)
  assert.equal(shippingDone({ items: [{ requires_shipping: true }], shipping_methods: [] }), false)
  assert.equal(shippingDone({ items: [{ requires_shipping: true }], shipping_methods: [{}] }), true)
})
