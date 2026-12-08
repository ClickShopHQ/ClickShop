import { Metadata } from "next"
import { Suspense } from "react"
import { getStoreLang } from "@lib/i18n/lang"
import { accountTexts } from "@lib/i18n/texts/account"

import ResetPassword from "@modules/account/components/reset-password"

export function generateMetadata(): Metadata {
  const t = accountTexts(getStoreLang())
  return {
    title: t.metaResetTitle,
    description: t.metaResetDescription,
    robots: { index: false, follow: false },
  }
}

export default function ResetPasswordPage() {
  return (
    <div className="w-full flex justify-center px-8 py-12">
      <Suspense fallback={null}>
        <ResetPassword />
      </Suspense>
    </div>
  )
}
