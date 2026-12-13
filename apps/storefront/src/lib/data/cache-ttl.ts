import "server-only"
import http from "node:http"
import https from "node:https"

import { CACHE_SETTINGS_PATH, cacheSettingsLoader, rawFromResponse } from "@lib/cache-settings-loader"
import { medusaBaseUrl, publishableKey } from "@lib/runtime-env"

/**
 * The store's cache time (seconds) for server rendering — see src/lib/cache-settings.ts.
 *
 * Read with node:http on purpose, NOT fetch(): inside a page Next records every fetch's `revalidate`, and a settings
 * read cached for 30 s would cut every page's cache time to 30 s; a no-store fetch would make a force-static page
 * dynamic. node:http is invisible to Next's cache.
 */
const getSettings = cacheSettingsLoader(
  () =>
    new Promise<unknown>((resolve, reject) => {
      const url = new URL(CACHE_SETTINGS_PATH, `${medusaBaseUrl()}/`)
      const mod = url.protocol === "https:" ? https : http
      const req = mod.get(
        url,
        { headers: { "x-publishable-api-key": publishableKey() || "", accept: "application/json" }, timeout: 3000 },
        (res) => {
          let body = ""
          res.setEncoding("utf8")
          res.on("data", (c) => {
            body += c
            if (body.length > 65536) req.destroy(new Error("cache settings: too large"))
          })
          res.on("end", () => {
            try {
              resolve(rawFromResponse(res.statusCode || 0, JSON.parse(body)))
            } catch (e) {
              reject(e)
            }
          })
        }
      )
      req.on("timeout", () => req.destroy(new Error("cache settings: timeout")))
      req.on("error", reject)
    })
)

export async function cacheTtlSeconds(): Promise<number> {
  return (await getSettings()).ttl
}
