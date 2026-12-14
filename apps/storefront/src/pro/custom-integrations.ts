import type { ReactNode } from "react"

import type { ActiveCustomIntegration, SlotName } from "../integrations/types"

/**
 * The store's switched-on custom integrations (key, public settings, lists, snippets). Read by
 * `<IntegrationSlot>` to decide which components of `src/integrations/` to draw. The plain store has no
 * backend for custom integrations, so nothing is active and no slot draws anything.
 */
export async function activeCustomIntegrations(): Promise<ActiveCustomIntegration[]> {
  return []
}

/** Wraps what a slot draws (a hosting add-on may hide it on its own pages). Passes it through in the plain store. */
export function SlotFrame({ children }: { name: SlotName; children: ReactNode }): ReactNode {
  return children
}
