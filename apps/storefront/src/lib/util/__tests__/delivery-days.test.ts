import { test } from "node:test"
import assert from "node:assert/strict"

import { deliveryDays, deliveryDaysText } from "../delivery-days"

test("delivery days text: plural, one day, none", () => {
  const t = { businessDays: "{days} business days", oneBusinessDay: "1 business day" }
  assert.equal(deliveryDaysText({ metadata: { cs_days: { min: 2, max: 4 } } }, t), "2–4 business days")
  assert.equal(deliveryDaysText({ metadata: { cs_days: { min: 1, max: 1 } } }, t), "1 business day")
  assert.equal(deliveryDaysText({ metadata: { cs_days: { min: 0, max: 0 } } }, t), "0 business days")
  assert.equal(deliveryDaysText({}, t), null)
})

test("delivery days: a range, one day, or nothing", () => {
  assert.equal(deliveryDays({ metadata: { cs_days: { min: 2, max: 4 } } }), "2–4")
  assert.equal(deliveryDays({ metadata: { cs_days: { min: 3, max: 3 } } }), "3")
  assert.equal(deliveryDays({ metadata: { cs_days: null } }), null)
  assert.equal(deliveryDays({ metadata: null }), null)
  assert.equal(deliveryDays(null), null)
})

test("delivery days: bad values show nothing", () => {
  assert.equal(deliveryDays({ metadata: { cs_days: { min: 4, max: 2 } } }), null)
  assert.equal(deliveryDays({ metadata: { cs_days: { min: -1, max: 2 } } }), null)
  assert.equal(deliveryDays({ metadata: { cs_days: { min: 1.5, max: 2 } } }), null)
  assert.equal(deliveryDays({ metadata: { cs_days: { min: "<b>", max: 2 } } }), null)
})
