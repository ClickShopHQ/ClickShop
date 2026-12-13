import { Metadata } from "next"

import { storeName } from "@lib/runtime-env"
import { storeSettings } from "@lib/store-settings"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
// The store's cache time comes from its catalogue fetches (lib/data/cookies.ts getCacheOptions, set in the hosting
// panel); this is only the ceiling, one week = MAX_TTL_SECONDS in lib/cache-settings.ts. Next needs a literal here.
export const revalidate = 604800

export function generateMetadata(): Metadata {
  return { title: "Contact", description: `How to contact ${storeName()}.` }
}

export default function ContactPage() {
  // the owner's contact details, when a hosting add-on loaded them (lib/store-settings.ts)
  const { email, phone } = storeSettings().contact ?? { email: null, phone: null }
  return (
    <PolicyPage title="Contact">
      {!email && !phone && <PlaceholderNotice />}
      <p>
        Questions about an order, shipping or returns? Contact {storeName()}{" "}
        customer service and include your order number.
      </p>
      {(email || phone) && (
        <ul data-testid="contact-details">
          {email && (
            <li>
              Email: <a href={`mailto:${email}`}>{email}</a>
            </li>
          )}
          {phone && (
            <li>
              Phone: <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} dir="ltr">{phone}</a>
            </li>
          )}
        </ul>
      )}
    </PolicyPage>
  )
}
