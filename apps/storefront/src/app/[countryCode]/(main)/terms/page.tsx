import { Metadata } from "next"

import { getPolicy, htmlToText } from "@lib/content"
import ContentHtml from "@modules/content/components/content-html"
import { storeName } from "@lib/runtime-env"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
// The store's cache time comes from its catalogue fetches (lib/data/cookies.ts getCacheOptions, set in the hosting
// panel); this is only the ceiling, one week = MAX_TTL_SECONDS in lib/cache-settings.ts. Next needs a literal here.
export const revalidate = 604800

const defaultMeta = (): Metadata => ({
  title: "Terms of service",
  description: `Terms that apply to purchases from ${storeName()}.`,
})

// ClickPress: src/content/policies/terms.json (e.g. imported from Shopify) replaces the text below.
export async function generateMetadata(): Promise<Metadata> {
  const policy = getPolicy("terms")
  const defaultMetadata = defaultMeta()
  return policy
    ? {
        ...defaultMetadata,
        title: policy.title || defaultMetadata.title,
        description: htmlToText(policy.body_html) || defaultMetadata.description,
      }
    : defaultMetadata
}

export default function TermsPage() {
  const policy = getPolicy("terms")
  if (policy) {
    return (
      <PolicyPage title={policy.title || "Terms of service"}>
        <ContentHtml html={policy.body_html} data-testid="policy-content" />
      </PolicyPage>
    )
  }
  return (
    <PolicyPage title="Terms of service">
      <PlaceholderNotice />
      <p>
        By placing an order with {storeName()} you agree to these terms. Prices,
        product availability and shipping options are shown on the product
        pages and at checkout, and may change without notice.
      </p>
      <p>
        Orders are confirmed by email once payment is received. Returns and
        refunds are handled according to our return policy.
      </p>
    </PolicyPage>
  )
}
