import { Metadata } from "next"

import { getStoreLang } from "@lib/i18n/lang"
import { cartTexts } from "@lib/i18n/texts/cart"
import InteractiveLink from "@modules/common/components/interactive-link"

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "404",
    description: cartTexts(getStoreLang()).notFoundMetaDescription,
  }
}

export default function NotFound() {
  const t = cartTexts(getStoreLang())
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)]">
      <h1 className="text-2xl-semi text-ui-fg-base">{t.notFoundTitle}</h1>
      <p className="text-small-regular text-ui-fg-base">{t.notFoundText}</p>
      <InteractiveLink href="/">{t.notFoundLink}</InteractiveLink>
    </div>
  )
}
