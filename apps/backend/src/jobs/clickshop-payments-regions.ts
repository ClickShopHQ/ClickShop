import type { MedusaContainer } from '@medusajs/framework/types'
import { ContainerRegistrationKeys } from '@medusajs/framework/utils'
import { clientFromEnv } from '../modules/clickshop-payments/client'
import { syncRegionLinks } from '../modules/clickshop-payments/regions'

/**
 * Every minute: offer (or stop offering) ClickShop payments at checkout to match the payments service's config
 * (src/modules/clickshop-payments/regions.ts). Does nothing when CLICKSHOP_PAYMENTS_URL / _TOKEN are not set.
 */
let running = false

export default async function clickshopPaymentsRegionsJob(container: MedusaContainer) {
  const client = clientFromEnv()
  if (!client || running) return
  running = true
  try {
    const plan = await syncRegionLinks(container, client)
    if (plan && (plan.add.length || plan.remove.length)) {
      container
        .resolve(ContainerRegistrationKeys.LOGGER)
        .info(`ClickShop payments: offered in ${plan.add.length} more region(s), removed from ${plan.remove.length}`)
    }
  } catch (e: any) {
    container.resolve(ContainerRegistrationKeys.LOGGER).warn(`ClickShop payments: region sync failed: ${e?.message ?? e}`)
  } finally {
    running = false
  }
}

export const config = {
  name: 'clickshop-payments-regions',
  schedule: '* * * * *',
}
