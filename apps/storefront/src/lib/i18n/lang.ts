import "server-only"

import fs from "fs"
import path from "path"
import { cache } from "react"

import { storeSettings } from "@lib/store-settings"

import type { StoreLang } from "./types"

/**
 * The store's language for its own texts (product, cart, checkout, account, order pages): the runtime setting a
 * hosting add-on may load (`lib/store-settings.ts`, changed without a rebuild), else the optional
 * `src/content/locale.json` `{ "lang": "he" | "en" }`. Missing or anything else → "en", so a store without either
 * looks exactly like the plain template.
 */
export const getStoreLang = (): StoreLang => storeSettings().lang ?? fileLang()

const fileLang = cache((): StoreLang => {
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
