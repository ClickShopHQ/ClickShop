import { login } from "@lib/data/customer"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import { useActionState } from "react"
import { useStoreLang } from "@lib/i18n/context"
import { accountTexts } from "@lib/i18n/texts/account"
import { ProSignInOptions } from "@pro/account"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Login = ({ setCurrentView }: Props) => {
  const [message, formAction] = useActionState(login, null)
  const t = accountTexts(useStoreLang())

  return (
    <div
      className="max-w-sm w-full flex flex-col items-center"
      data-testid="login-page"
    >
      <h1 className="text-large-semi uppercase mb-6">{t.welcomeBack}</h1>
      <p className="text-center text-base-regular text-ui-fg-base mb-8">
        {t.signInIntro}
      </p>
      {message?.state === "verification_required" && (
        <div
          className="w-full mb-6 text-center text-base-regular text-ui-fg-base bg-ui-bg-subtle border border-ui-border-base rounded-rounded p-4"
          data-testid="login-verification-message"
        >
          {t.verificationSentPrefix}
          <strong>{message.email}</strong>. {t.verificationSentLogin}
        </div>
      )}
      <ProSignInOptions />
      <form className="w-full" action={formAction}>
        <div className="flex flex-col w-full gap-y-2">
          <Input
            label={t.email}
            name="email"
            type="email"
            title={t.validEmailTitle}
            autoComplete="email"
            required
            data-testid="email-input"
          />
          <Input
            label={t.password}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            data-testid="password-input"
          />
        </div>
        <button
          type="button"
          onClick={() => setCurrentView(LOGIN_VIEW.FORGOT)}
          className="mt-2 text-small-regular text-ui-fg-subtle underline"
          data-testid="forgot-password-link"
        >
          {t.forgotPassword}
        </button>
        <ErrorMessage
          error={message?.state === "error" ? message.error : null}
          data-testid="login-error-message"
        />
        <SubmitButton data-testid="sign-in-button" className="w-full mt-6">
          {t.signIn}
        </SubmitButton>
      </form>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        {t.notMember}{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.REGISTER)}
          className="underline"
          data-testid="register-button"
        >
          {t.joinUs}
        </button>
        .
      </span>
    </div>
  )
}

export default Login
