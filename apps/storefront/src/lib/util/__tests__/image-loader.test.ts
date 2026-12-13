import { test } from "node:test"
import assert from "node:assert/strict"

import imageLoader, { variantSrc } from "../image-loader"

const up = "https://shop.example/static/1765620000000-shirt.jpg"

test("an upload gets the smallest copy at least as wide as asked", () => {
  assert.equal(variantSrc(up, 16), `${up}.w400.webp`)
  assert.equal(variantSrc(up, 400), `${up}.w400.webp`)
  assert.equal(variantSrc(up, 401), `${up}.w800.webp`)
  assert.equal(variantSrc(up, 800), `${up}.w800.webp`)
  assert.equal(variantSrc(up, 1200), `${up}.w1600.webp`)
  assert.equal(variantSrc(up, 3840), `${up}.w1600.webp`)
  assert.equal(imageLoader({ src: "/static/1765620000000-a.PNG", width: 800, quality: 50 }), "/static/1765620000000-a.PNG.w800.webp")
  assert.equal(
    variantSrc("http://localhost:9000/static/1765620000000-%D7%97%D7%95%D7%9C%D7%A6%D7%94.webp", 640),
    "http://localhost:9000/static/1765620000000-%D7%97%D7%95%D7%9C%D7%A6%D7%94.webp.w800.webp"
  )
})

test("anything else is left alone", () => {
  for (const s of [
    "/sprylo/hero.jpg",
    "https://cdn.example/static/hero.jpg",
    "https://shop.example/static/1765620000000-a.gif",
    "https://shop.example/static/1765620000000-a.svg",
    `${up}?v=2`,
    `${up}.w400.webp`,
    "https://shop.example/static/private-1765620000000-a.jpg",
    "/_next/static/media/logo.1a2b3c.png",
    "",
  ]) {
    assert.equal(variantSrc(s, 800), s, s)
  }
})
