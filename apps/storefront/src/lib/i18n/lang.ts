import "server-only"

import fs from "fs"
import path from "path"
import { cache } from "react"

import type { StoreLang } from "./types"

/**
 * The store's language for its own texts (product, cart, checkout, account, order pages): the optional
 * `src/content/locale.json` `{ "lang": "he" | "en" }`. Missing or anything else → "en", so a store without that
 * file looks exactly like the plain template.
 */
export const getStoreLang = cache((): StoreLang => {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "content", "locale.json"), "utf8"))
    const lang = String(raw?.lang ?? "").toLowerCase()
    return lang === "he" || lang.startsWith("he-") ? "he" : "en"
  } catch {
    return "en"
  }
})

/** `dir` for `<html>`: Hebrew is right-to-left. */
export const storeDir = (lang: StoreLang): "rtl" | "ltr" => (lang === "he" ? "rtl" : "ltr")
