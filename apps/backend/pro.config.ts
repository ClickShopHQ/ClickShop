/*
 * Extension point: extra Medusa modules and payment providers, merged into medusa-config.ts.
 *
 * Empty in the plain store (the store keeps Medusa's default auth: email + password). A hosting provider may replace this file at build time; if you run the store yourself,
 * you can add your own here (https://docs.medusajs.com/learn/fundamentals/modules).
 */
type ModuleEntry = { resolve: string; key?: string; options?: Record<string, unknown>; dependencies?: string[] }
type ProviderEntry = { resolve: string; id: string; options?: Record<string, unknown> }

/*
 * authProviders: extra auth providers (e.g. a social sign-in). When set, medusa-config.ts registers the auth module
 * with Medusa's `emailpass` FIRST plus these. authMethodsPerActor: which provider ids each actor type may use
 * (Medusa `http.authMethodsPerActor`); keep `user: ['emailpass']` so admins stay on a password.
 */

const pro: {
  modules: ModuleEntry[]
  paymentProviders: ProviderEntry[]
  authProviders: ProviderEntry[]
  /** Extra fulfillment providers (e.g. live carrier rates). Medusa's manual one is always registered first. */
  fulfillmentProviders?: ProviderEntry[]
  authMethodsPerActor?: Record<string, string[]>
} = {
  modules: [],
  paymentProviders: [],
  authProviders: [],
  fulfillmentProviders: [],
}

export default pro
