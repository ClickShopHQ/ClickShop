import { ContainerRegistrationKeys, Modules } from '@medusajs/framework/utils'
import { ClickShopPaymentsClient, ServiceError } from './client'
import { PROVIDER_ID, ServiceConfig } from './lib'

/*
 * Offer ClickShop payments at checkout exactly where the service says it can take the money: in every region whose
 * currency the service's config lists ("*" = any), while the service says the store is enabled. A store whose
 * token the service refuses ("unavailable") stops offering it. A service that cannot be reached changes nothing.
 */

export type RegionRow = { id: string; currency_code: string; payment_providers?: { id: string }[] | null }

/** Which regions to link and which to unlink, for a config (null = the service refused this store). */
export function planRegionLinks(regions: RegionRow[], config: ServiceConfig | null): { add: string[]; remove: string[] } {
  const add: string[] = []
  const remove: string[] = []
  for (const r of regions) {
    const has = (r.payment_providers ?? []).some((p) => p?.id === PROVIDER_ID)
    const cur = String(r.currency_code || '').toLowerCase()
    const want =
      !!config && config.enabled && (config.currencies.includes('*') || config.currencies.includes(cur))
    if (want && !has) add.push(r.id)
    if (!want && has) remove.push(r.id)
  }
  return { add, remove }
}

export async function syncRegionLinks(container: any, client: ClickShopPaymentsClient): Promise<{ add: string[]; remove: string[] } | null> {
  let config: ServiceConfig | null
  try {
    // always a FRESH read: the client caches the config for 60 s, and a stale "off" here would take back a link that
    // was just added after the owner turned card payments on (another process may sync right after a settings save)
    client.clearConfig()
    config = await client.config()
  } catch (e) {
    if (e instanceof ServiceError && e.unavailable) config = null
    else return null
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const { data: regions } = await query.graph({ entity: 'region', fields: ['id', 'currency_code', 'payment_providers.id'] })
  const plan = planRegionLinks(regions as RegionRow[], config)
  const pair = (regionId: string) => ({
    [Modules.REGION]: { region_id: regionId },
    [Modules.PAYMENT]: { payment_provider_id: PROVIDER_ID },
  })
  for (const id of plan.add) await link.create(pair(id))
  for (const id of plan.remove) await link.dismiss(pair(id))
  return plan
}
