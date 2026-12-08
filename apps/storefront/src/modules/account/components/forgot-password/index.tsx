"use client"

import { requestPasswordReset } from "@lib/data/customer"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import { useActionState } from "react"
import { useStoreLang } from "@lib/i18n/context"
import { accountTexts } from "@lib/i18n/texts/account"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

// ClickShop: ask for a password-reset email (see requestPasswordReset).
const ForgotPassword = ({ setCurrentView }: Props) => {
  const [message, formAction] = useActionState(requestPasswordReset, null)
  const t = accountTexts(useStoreLang())

  return (
    <div className="max-w-sm w-full flex flex-col items-center" data-testid="forgot-password-page">
      <h1 className="text-large-semi uppercase mb-6">{t.resetYourPassword}</h1>
      {message?.state === "sent" ? (
        <p
          className="w-full text-center text-base-regular text-ui-fg-base bg-ui-bg-subtle border border-ui-border-base rounded-rounded p-4"
          data-testid="forgot-password-sent"
        >
          {t.resetSentPrefix}
          <strong>{message.email}</strong>
          {t.resetSentSuffix}
        </p>
      ) : (
        <>
          <p className="text-center text-base-regular text-ui-fg-base mb-8">
            {t.forgotIntro}
          </p>
          <form className="w-full" action={formAction}>
            <Input label={t.email} name="email" type="email" autoComplete="email" required data-testid="forgot-email-input" />
            <ErrorMessage error={message?.state === "error" ? message.error : null} data-testid="forgot-password-error" />
            <SubmitButton data-testid="forgot-password-button" className="w-full mt-6">
              {t.sendResetLink}
            </SubmitButton>
          </form>
        </>
      )}
      <button
        onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
        className="underline text-small-regular mt-6"
        data-testid="back-to-login"
      >
        {t.backToSignIn}
      </button>
    </div>
  )
}

export default ForgotPassword
