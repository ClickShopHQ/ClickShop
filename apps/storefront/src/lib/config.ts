import { getLocaleHeader } from "@lib/util/get-locale-header"
import Medusa, { FetchArgs, FetchInput } from "@medusajs/js-sdk"

import { medusaBaseUrl, publishableKey } from "@lib/runtime-env"

// Runtime config (ClickPress): server code reaches Medusa on the VM's loopback, the browser at its own origin.
export const sdk = new Medusa({
  baseUrl: medusaBaseUrl(),
  debug: process.env.NODE_ENV === "development",
  publishableKey: publishableKey(),
})

const originalFetch = sdk.client.fetch.bind(sdk.client)

sdk.client.fetch = async <T>(
  input: FetchInput,
  init?: FetchArgs
): Promise<T> => {
  const headers = init?.headers ?? {}
  let localeHeader: Record<string, string | null> | undefined
  try {
    localeHeader = await getLocaleHeader()
    headers["x-medusa-locale"] ??= localeHeader["x-medusa-locale"]
  } catch {}

  const newHeaders = {
    ...localeHeader,
    ...headers,
  }
  init = {
    ...init,
    headers: newHeaders,
  }
  return originalFetch(input, init)
}
