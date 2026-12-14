// Run: pnpm -C apps/storefront test   (Node's own runner; Node >= 22.18 strips the types)
import { test } from "node:test"
import assert from "node:assert/strict"

import { slotComponents, slotUsed } from "../integration-slots"

const Bar = () => null
const Block = () => null
const Other = () => null

const registry: any = {
  custom_bar: { slots: { body: Bar, product: Block } },
  custom_off: { slots: { body: Other } },
  custom_head: { slots: { head: Other } },
}
const active: any = [
  { key: "custom_bar", settings: { threshold: 200, text: "x" }, snippets: [], lists: [], slots: ["body"] },
  { key: "custom_head", settings: null, snippets: [], lists: [], slots: [] },
  { key: "custom_not_registered", settings: {}, snippets: [], lists: [], slots: ["body"] },
]

test("integration slots: only registered AND active keys, with a component for that slot", () => {
  const body = slotComponents(registry, active, "body")
  assert.deepEqual(body.map((x) => x.key), ["custom_bar"])
  assert.equal(body[0].Component, Bar)
  assert.deepEqual(body[0].settings, { threshold: 200, text: "x" })
  // the product slot of the same integration
  assert.deepEqual(slotComponents(registry, active, "product").map((x) => x.Component), [Block])
  // missing settings → {}
  assert.deepEqual(slotComponents(registry, active, "head")[0].settings, {})
  // nothing for a slot nobody fills
  assert.deepEqual(slotComponents(registry, active, "cart"), [])
})

test("integration slots: the plain store (nothing active) draws nothing", () => {
  assert.deepEqual(slotComponents(registry, [], "body"), [])
  assert.deepEqual(slotComponents({}, active, "body"), [])
})

test("integration slots: a junk active list never throws", () => {
  assert.deepEqual(slotComponents(registry, [null, { nokey: 1 }] as any, "body"), [])
})

test("integration slots: slotUsed skips the store call when no component uses the slot", () => {
  assert.equal(slotUsed(registry, "body"), true)
  assert.equal(slotUsed(registry, "footer"), false)
  assert.equal(slotUsed({}, "body"), false)
})
