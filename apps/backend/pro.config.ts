/*
 * Extension point: extra Medusa modules and payment providers, merged into medusa-config.ts.
 *
 * Empty in the plain store. A hosting provider may replace this file at build time; if you run the store yourself,
 * you can add your own here (https://docs.medusajs.com/learn/fundamentals/modules).
 */
type ModuleEntry = { resolve: string; key?: string; options?: Record<string, unknown>; dependencies?: string[] }
type ProviderEntry = { resolve: string; id: string; options?: Record<string, unknown> }

const pro: { modules: ModuleEntry[]; paymentProviders: ProviderEntry[] } = {
  modules: [],
  paymentProviders: [],
}

export default pro
