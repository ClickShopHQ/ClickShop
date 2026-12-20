"use server"

import { sdk } from "@lib/config"
import { getAuthHeaders } from "./cookies"
import { HttpTypes } from "@medusajs/types"

export const listCartPaymentMethods = async (regionId: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<HttpTypes.StorePaymentProviderListResponse>(
      `/store/payment-providers`,
      {
        method: "GET",
        query: { region_id: regionId },
        headers,
        // never cached: this list decides what the shopper can pay with. Cached, a provider the owner just turned on
        // (or off) stayed hidden (or offered) for up to a minute. One small call per checkout render.
        cache: "no-store",
      }
    )
    .then(({ payment_providers }) =>
      payment_providers
        // A provider the backend no longer runs stays linked to the region but comes back disabled
        // (e.g. a connector whose settings were removed): never offer it at checkout.
        .filter((p) => (p as { is_enabled?: boolean }).is_enabled !== false)
        .sort((a, b) => {
          return a.id > b.id ? 1 : -1
        })
    )
    .catch(() => {
      return null
    })
}
