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
  title: "Privacy policy",
  description: `How ${storeName()} collects and uses personal data.`,
})

// ClickPress: src/content/policies/privacy.json (e.g. imported from Shopify) replaces the text below.
export async function generateMetadata(): Promise<Metadata> {
  const policy = getPolicy("privacy")
  const defaultMetadata = defaultMeta()
  return policy
    ? {
        ...defaultMetadata,
        title: policy.title || defaultMetadata.title,
        description: htmlToText(policy.body_html) || defaultMetadata.description,
      }
    : defaultMetadata
}

export default function PrivacyPage() {
  const policy = getPolicy("privacy")
  if (policy) {
    return (
      <PolicyPage title={policy.title || "Privacy policy"}>
        <ContentHtml html={policy.body_html} data-testid="policy-content" />
      </PolicyPage>
    )
  }
  return (
    <PolicyPage title="Privacy policy">
      <PlaceholderNotice />
      <p>
        {storeName()} collects the information you provide at checkout, such as
        your name, email address and shipping address, to process and deliver
        your order.
      </p>
      <p>
        Payment details are handled by our payment provider and are not stored
        by the store. Cookies are used to keep your cart and sign-in session.
      </p>
    </PolicyPage>
  )
}
