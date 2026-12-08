import { Metadata } from "next"

import { getPolicy, htmlToText } from "@lib/content"
import ContentHtml from "@modules/content/components/content-html"
import { STORE_NAME } from "@lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

const defaultMetadata: Metadata = {
  title: "Terms of service",
  description: `Terms that apply to purchases from ${STORE_NAME}.`,
}

// ClickPress: src/content/policies/terms.json (e.g. imported from Shopify) replaces the text below.
export async function generateMetadata(): Promise<Metadata> {
  const policy = getPolicy("terms")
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
        By placing an order with {STORE_NAME} you agree to these terms. Prices,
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
