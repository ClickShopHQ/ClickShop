import { Metadata } from "next"
import { Suspense } from "react"
import { getStoreLang } from "@lib/i18n/lang"
import { accountTexts } from "@lib/i18n/texts/account"

import VerifyAccount from "@modules/account/components/verify-account"

export function generateMetadata(): Metadata {
  const t = accountTexts(getStoreLang())
  return { title: t.metaVerifyTitle, description: t.metaVerifyDescription }
}

export default function VerifyAccountPage() {
  const t = accountTexts(getStoreLang())
  return (
    <div className="w-full flex justify-center px-8 py-12">
      <Suspense
        fallback={
          <p className="text-base-regular text-ui-fg-base">
            {t.verifying}
          </p>
        }
      >
        <VerifyAccount />
      </Suspense>
    </div>
  )
}
