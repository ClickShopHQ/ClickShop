import type { HttpTypes } from "@medusajs/types"

import { getStoreLang } from "@lib/i18n/lang"
import { defaultRegion } from "@lib/runtime-env"
import { slotComponents, slotUsed } from "@lib/util/integration-slots"
import { activeCustomIntegrations, SlotFrame } from "@pro/custom-integrations"

import { customIntegrations } from "../../integrations"
import type { SlotName } from "../../integrations/types"

/**
 * Draws the custom integrations' components for one place on the page (server component). A component appears
 * only while its integration is switched on and configured; on/off needs no rebuild (the active list is store
 * data, cached like the other integrations and refreshed when the owner changes it).
 *
 * Mounted in: root layout (`head`, `body`), home, product page, cart, checkout, footer. Keep these mounts.
 * Nothing registered for this slot → no store call at all.
 */
export default async function IntegrationSlot({
  name,
  product,
  cart,
  countryCode,
}: {
  name: SlotName
  product?: HttpTypes.StoreProduct
  cart?: HttpTypes.StoreCart | null
  countryCode?: string
}) {
  if (!slotUsed(customIntegrations, name)) return null
  const items = slotComponents(customIntegrations, await activeCustomIntegrations(), name)
  if (items.length === 0) return null
  const lang = getStoreLang()
  const cc = countryCode || defaultRegion()
  return (
    <SlotFrame name={name}>
      {items.map(({ key, Component, settings }) => (
        <Component key={key} settings={settings} lang={lang} product={product} cart={cart} countryCode={cc} />
      ))}
    </SlotFrame>
  )
}
