"use client"

import { resetPassword } from "@lib/data/customer"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useSearchParams } from "next/navigation"
import { useActionState } from "react"
import { useStoreLang } from "@lib/i18n/context"
import { accountTexts } from "@lib/i18n/texts/account"

// ClickShop: the page the password-reset email links to (/reset-password?token=…&email=…).
const ResetPassword = () => {
  const params = useSearchParams()
  const token = params.get("token") || ""
  const email = params.get("email") || ""
  const [message, formAction] = useActionState(resetPassword, null)
  const t = accountTexts(useStoreLang())

  if (message?.state === "done") {
    return (
      <div className="max-w-sm w-full flex flex-col items-center gap-4" data-testid="reset-password-done">
        <h1 className="text-large-semi uppercase">{t.passwordChanged}</h1>
        <p className="text-center text-base-regular">{t.signInWithNew}</p>
        <LocalizedClientLink href="/account" className="underline">
          {t.signIn}
        </LocalizedClientLink>
      </div>
    )
  }

  return (
    <div className="max-w-sm w-full flex flex-col items-center" data-testid="reset-password-page">
      <h1 className="text-large-semi uppercase mb-6">{t.chooseNewPassword}</h1>
      {email ? <p className="text-center text-base-regular mb-6">{email}</p> : null}
      <form className="w-full" action={formAction}>
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="email" value={email} />
        <div className="flex flex-col w-full gap-y-2">
          <Input label={t.newPassword} name="password" type="password" autoComplete="new-password" required data-testid="new-password-input" />
          <Input label={t.repeatNewPassword} name="confirm_password" type="password" autoComplete="new-password" required data-testid="confirm-password-input" />
        </div>
        <ErrorMessage error={message?.state === "error" ? message.error : null} data-testid="reset-password-error" />
        <SubmitButton data-testid="reset-password-button" className="w-full mt-6">
          {t.saveNewPassword}
        </SubmitButton>
      </form>
    </div>
  )
}

export default ResetPassword
