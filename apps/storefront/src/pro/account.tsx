"use client"

/** Above the email/password form on the sign-in and register views (e.g. other ways to sign in). Nothing in the plain store. */
export function ProSignInOptions(): React.ReactNode {
  return null
}

/** Extra inputs at the end of the register form, sent with it (see `proCustomerMetadata`). Nothing in the plain store. */
export function ProRegisterFields(): React.ReactNode {
  return null
}

/** Extra lines in the order page's Delivery block (e.g. a carrier tracking link). Nothing in the plain store. */
export function ProOrderShippingExtra(_props: { order: import("@medusajs/types").HttpTypes.StoreOrder }): React.ReactNode {
  return null
}
