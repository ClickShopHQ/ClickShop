import "server-only"

import { activeCustomIntegrations } from "@pro/custom-integrations"

import type { ActiveCustomIntegration } from "./types"

/**
 * One custom integration as the shop sees it (public settings, lists, snippets), or null while it is off or not
 * configured. For server components that need it outside a slot (a slot component already gets `settings`).
 */
export async function customIntegration(key: string): Promise<ActiveCustomIntegration | null> {
  return (await activeCustomIntegrations()).find((a) => a.key === key) ?? null
}
