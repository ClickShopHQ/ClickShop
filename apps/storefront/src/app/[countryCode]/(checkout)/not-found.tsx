import { getStoreLang } from "@lib/i18n/lang"
import { checkoutTexts } from "@lib/i18n/texts/checkout"
import InteractiveLink from "@modules/common/components/interactive-link"
import { Metadata } from "next"

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "404",
    description: checkoutTexts(getStoreLang()).notFoundMetaDescription,
  }
}

export default async function NotFound() {
  const t = checkoutTexts(getStoreLang())
  return (
    <div className="flex flex-col gap-4 items-center justify-center min-h-[calc(100vh-64px)]">
      <h1 className="text-2xl-semi text-ui-fg-base">{t.notFoundTitle}</h1>
      <p className="text-small-regular text-ui-fg-base">{t.notFoundText}</p>
      <InteractiveLink href="/">{t.notFoundLink}</InteractiveLink>
    </div>
  )
}
