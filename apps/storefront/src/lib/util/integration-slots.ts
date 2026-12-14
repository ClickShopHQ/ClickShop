import type { ActiveCustomIntegration, CustomIntegrationCode, SlotComponent, SlotName, SettingValue } from "../../integrations/types"

/**
 * Which components a slot draws (pure; tested in __tests__/integration-slots.test.ts): every registered
 * integration that has a component for this slot AND is in the store's active list (switched on + configured).
 * Registry order. A key that is registered but not active (off, removed, or a plain store) draws nothing.
 */
export function slotComponents(
  registry: Record<string, CustomIntegrationCode>,
  active: ActiveCustomIntegration[],
  slot: SlotName
): { key: string; Component: SlotComponent; settings: Record<string, SettingValue> }[] {
  const byKey = new Map(active.filter((a) => a && typeof a.key === "string").map((a) => [a.key, a]))
  const out: { key: string; Component: SlotComponent; settings: Record<string, SettingValue> }[] = []
  for (const [key, code] of Object.entries(registry)) {
    const Component = code?.slots?.[slot]
    const a = byKey.get(key)
    if (!Component || !a) continue
    out.push({ key, Component, settings: a.settings && typeof a.settings === "object" ? a.settings : {} })
  }
  return out
}

/** True when any registered integration has a component for this slot (no store call otherwise). */
export const slotUsed = (registry: Record<string, CustomIntegrationCode>, slot: SlotName) =>
  Object.values(registry).some((c) => !!c?.slots?.[slot])
