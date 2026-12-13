import { Metadata } from "next"

import { getPolicy, htmlToText } from "@lib/content"
import ContentHtml from "@modules/content/components/content-html"
import { getStorePolicies } from "@lib/data/store-policies"
import { PoliciesUnavailable, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
// The store's cache time comes from its catalogue fetches (lib/data/cookies.ts getCacheOptions, set in the hosting
// panel); this is only the ceiling, one week = MAX_TTL_SECONDS in lib/cache-settings.ts. Next needs a literal here.
export const revalidate = 604800

const defaultMetadata: Metadata = {
  title: "Return policy",
  description: "How to return items and get a refund.",
}

// ClickPress: src/content/policies/returns.json (e.g. imported from Shopify) replaces the text below.
export async function generateMetadata(): Promise<Metadata> {
  const policy = getPolicy("returns")
  return policy
    ? {
        ...defaultMetadata,
        title: policy.title || defaultMetadata.title,
        description: htmlToText(policy.body_html) || defaultMetadata.description,
      }
    : defaultMetadata
}

export default async function ReturnsPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const policy = getPolicy("returns")
  if (policy) {
    return (
      <PolicyPage title={policy.title || "Return policy"}>
        <ContentHtml html={policy.body_html} data-testid="policy-content" />
      </PolicyPage>
    )
  }
  const { countryCode } = await props.params
  const { current } = await getStorePolicies(countryCode)

  return (
    <PolicyPage title="Return policy">
      {current ? (
        <>
          <p>
            You can return items within {current.returnWindowDays} days of
            delivery. Items are returned by mail.
          </p>
          <p>
            {current.freeReturns
              ? "Return shipping is free."
              : "Return shipping costs are paid by the customer."}
          </p>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
    </PolicyPage>
  )
}
