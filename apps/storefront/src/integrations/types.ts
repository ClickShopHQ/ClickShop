import type { HttpTypes } from "@medusajs/types"
import type { ComponentType } from "react"

/**
 * Custom integrations — the page-code side. See "Custom integrations" in AGENTS.md.
 *
 * A custom integration is made of a RECIPE (settings, data lists, triggers, snippets — kept by the store backend,
 * switched on and off by the owner) and, optionally, PAGE CODE: React components in `src/integrations/<key>/`,
 * registered in `src/integrations/index.ts`, drawn by `<IntegrationSlot name="…" />` only while the integration is
 * switched on and configured.
 */

/** The places on the page a component can be drawn. */
export type SlotName = "head" | "body" | "home" | "product" | "cart" | "checkout" | "footer"

export const SLOT_NAMES: readonly SlotName[] = ["head", "body", "home", "product", "cart", "checkout", "footer"]

/** A settings value as the owner saved it (only the fields the recipe marks `public`; never a secret). */
export type SettingValue = string | number | boolean | null

/** What every slot component receives. */
export type SlotProps = {
  /** the integration's PUBLIC settings (recipe fields with `public: true`), by field name */
  settings: Record<string, SettingValue>
  /** the store's language */
  lang: "he" | "en"
  /** the product, on the product page only */
  product?: HttpTypes.StoreProduct
  /** the cart, on the cart and checkout pages only (null = no cart yet) */
  cart?: HttpTypes.StoreCart | null
  /** the country code in the address (`il` in `/il/products/…`) */
  countryCode: string
}

export type SlotComponent = ComponentType<SlotProps>

/** One registered integration: a component per slot it uses. */
export type CustomIntegrationCode = { slots: Partial<Record<SlotName, SlotComponent>> }

/** A data list of an active integration, as the page may see it. */
export type ActiveList = {
  name: string
  fields: { name: string; type: string; label?: { he?: string; en?: string }; required?: boolean; options?: { value: string; label?: { he?: string; en?: string } }[] }[]
  consent: { required: boolean; text: { he?: string; en?: string } } | null
}

/** One switched-on, configured integration, as the store backend serves it to the shop. */
export type ActiveCustomIntegration = {
  key: string
  settings: Record<string, SettingValue>
  snippets: { id: string; place: "head" | "body_end"; html: string; tracking: boolean }[]
  lists: ActiveList[]
  slots: SlotName[]
}
