import { storeName } from "@lib/runtime-env"
import { Metadata } from "next"
import { getStoreLang } from "@lib/i18n/lang"
import { accountTexts } from "@lib/i18n/texts/account"

import LoginTemplate from "@modules/account/templates/login-template"

export function generateMetadata(): Metadata {
  const t = accountTexts(getStoreLang())
  return {
    title: t.metaSignInTitle,
    description: t.metaSignInDescription(storeName()),
  }
}

export default function Login() {
  return <LoginTemplate />
}
