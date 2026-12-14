import { medusaBaseUrl, publishableKey } from "@lib/runtime-env"

/**
 * Save one entry in a data list of a custom integration (a sign-up, a "tell me when it is back", a contact form).
 * Call it from a client component (the store limits it per visitor, so it must come from the shopper's browser).
 *
 *   const r = await submitToList("custom_back_in_stock", "signups", { email, product_id }, consentTicked)
 *   if (!r.ok) show(r.code)   // "bad-data" (data did not match the list), "consent-required", "limit-entries",
 *                             // "rate-limited", "not-found" (off / no such list / not writable from the shop), …
 *
 * The list must allow storefront writes (`public_write: true` in the recipe) and its integration must be on.
 * `consent` is required when the list asks for it.
 */
export type SubmitResult = { ok: true } | { ok: false; code: string; message: string | null }

const KEY = /^custom_[a-z0-9_]{1,33}$/
const LIST = /^[a-z][a-z0-9_]{0,30}$/

export async function submitToList(
  key: string,
  list: string,
  data: Record<string, unknown>,
  consent?: boolean
): Promise<SubmitResult> {
  if (!KEY.test(key) || !LIST.test(list)) return { ok: false, code: "not-found", message: null }
  const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json" }
  const pk = publishableKey()
  if (pk) headers["x-publishable-api-key"] = pk
  try {
    const r = await fetch(`${medusaBaseUrl()}/store/custom-integrations/${key}/lists/${list}`, {
      method: "POST",
      headers,
      body: JSON.stringify(consent === undefined ? { data } : { data, consent }),
      cache: "no-store",
    })
    if (r.ok) return { ok: true }
    const j = (await r.json().catch(() => null)) as { code?: unknown; message?: unknown } | null
    return {
      ok: false,
      code: typeof j?.code === "string" ? j.code : r.status === 429 ? "rate-limited" : "store-error",
      message: typeof j?.message === "string" ? j.message : null,
    }
  } catch {
    return { ok: false, code: "unreachable", message: null }
  }
}
