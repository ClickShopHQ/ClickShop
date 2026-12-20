import { ContainerRegistrationKeys } from '@medusajs/framework/utils'
import { ClickShopPaymentsClient } from '../client'
import { PROVIDER_ID } from '../lib'
import { planRegionLinks, syncRegionLinks } from '../regions'

/** A container with one ILS region (not linked yet) and a link service that records calls. */
function fakeContainer(linked = false) {
  const created: any[] = []
  const dismissed: any[] = []
  const container = {
    resolve: (key: string) => {
      if (key === ContainerRegistrationKeys.QUERY)
        return {
          graph: async () => ({
            data: [{ id: 'reg_1', currency_code: 'ils', payment_providers: linked ? [{ id: PROVIDER_ID }] : [] }],
          }),
        }
      if (key === ContainerRegistrationKeys.LINK)
        return { create: async (x: any) => created.push(x), dismiss: async (x: any) => dismissed.push(x) }
      throw new Error(`unexpected ${key}`)
    },
  }
  return { container, created, dismissed }
}

/** A client whose service answers `enabled` from a variable the test flips. */
function client(state: { enabled: boolean; calls: number }) {
  const fetch = async () => {
    state.calls++
    return { ok: true, status: 200, text: async () => JSON.stringify({ enabled: state.enabled, currencies: ['ils'] }) }
  }
  return new ClickShopPaymentsClient({ url: 'https://pay.example.test', token: 't' } as any, fetch as any)
}

describe('region links for ClickShop payments', () => {
  it('planRegionLinks: link where enabled + currency fits, unlink where not', () => {
    const regions = [
      { id: 'a', currency_code: 'ils', payment_providers: [] },
      { id: 'b', currency_code: 'usd', payment_providers: [{ id: PROVIDER_ID }] },
    ]
    expect(planRegionLinks(regions, { enabled: true, currencies: ['ils'] } as any)).toEqual({ add: ['a'], remove: ['b'] })
    expect(planRegionLinks(regions, null)).toEqual({ add: [], remove: ['b'] })
  })

  it('syncRegionLinks reads the config FRESH every time (a cached "off" must not take back a link just added)', async () => {
    const state = { enabled: false, calls: 0 }
    const c = client(state)
    // the cache now holds "off" (as a worker that read it a moment before the owner's save would)
    expect((await c.config()).enabled).toBe(false)
    state.enabled = true
    const { container, created, dismissed } = fakeContainer(false)
    const plan = await syncRegionLinks(container, c)
    expect(plan).toEqual({ add: ['reg_1'], remove: [] })
    expect(created).toHaveLength(1)
    expect(dismissed).toHaveLength(0)
    expect(state.calls).toBe(2)
  })
})
