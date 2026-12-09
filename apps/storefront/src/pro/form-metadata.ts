/**
 * Metadata taken from the extra form inputs of `account.tsx` / `checkout.tsx` (server side). The plain store adds none.
 *   proCustomerMetadata → the new customer's `metadata` (register form)
 *   proCartMetadata     → the cart's `metadata` (checkout address step); undefined = leave it as it is
 */
export function proCustomerMetadata(_form: FormData): Record<string, unknown> {
  return {}
}

export function proCartMetadata(_form: FormData): Record<string, unknown> | undefined {
  return undefined
}
