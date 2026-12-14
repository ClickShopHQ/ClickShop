import type { CustomIntegrationCode } from "./types"

export type { SlotName, SlotProps, SlotComponent, CustomIntegrationCode, ActiveCustomIntegration } from "./types"
export { callIntegration } from "./call"
export type { CallResult, CallOptions } from "./call"
export { submitToList } from "./submit"

/**
 * The page code of the store's custom integrations: one entry per integration key, one component per slot.
 * Empty in a new store. Add an integration's components under `src/integrations/<key>/` and one line here, e.g.
 *
 *   import { FreeShippingBar } from "./custom_free_shipping/bar"
 *   export const customIntegrations: … = {
 *     custom_free_shipping: { slots: { body: FreeShippingBar } },
 *   }
 *
 * A component is drawn only while its integration is switched on (and its required settings are filled) — see
 * "Custom integrations" in AGENTS.md.
 */
export const customIntegrations: Record<string, CustomIntegrationCode> = {}
