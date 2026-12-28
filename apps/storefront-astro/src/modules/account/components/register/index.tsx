"use client"

import { storeName } from "@lib/store-config"
import { useT } from "@lib/i18n"
import { useActionState, useEffect } from "react"
import Input from "@modules/common/components/input"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import StoreLogo from "@modules/layout/components/store-logo"
import { signup } from "@lib/data/customer"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Register = ({ setCurrentView }: Props) => {
  const t = useT()
  const [message, formAction] = useActionState(signup, null)

  // Signed in: reload so the account area, header and cart pick up the session.
  useEffect(() => {
    if (message?.state === "success") {
      window.location.reload()
    }
  }, [message])

  return (
    <div
      className="max-w-sm flex flex-col items-center"
      data-testid="register-page"
    >
      <StoreLogo variant="header" className="mb-6 h-10 max-w-[14rem]" />
      <h1 className="text-large-semi uppercase mb-6">
        {t("register.title", { store: storeName() })}
      </h1>
      <p className="text-center text-base-regular text-ui-fg-base mb-4">
        {t("register.body")}
      </p>
      {message?.state === "verification_required" && (
        <div
          className="w-full mb-4 text-center text-base-regular text-ui-fg-base bg-ui-bg-subtle border border-ui-border-base rounded-rounded p-4"
          data-testid="register-verification-message"
        >
          {t("login.verifySent")}{" "}
          <strong dir="ltr">{message.email}</strong>.{" "}
          {t("register.checkInbox")}
        </div>
      )}
      <form className="w-full flex flex-col" action={formAction}>
        <div className="flex flex-col w-full gap-y-2">
          <Input
            label={t("form.firstName")}
            name="first_name"
            required
            autoComplete="given-name"
            data-testid="first-name-input"
          />
          <Input
            label={t("form.lastName")}
            name="last_name"
            required
            autoComplete="family-name"
            data-testid="last-name-input"
          />
          <Input
            label={t("login.email")}
            name="email"
            required
            type="email"
            dir="ltr"
            autoComplete="email"
            data-testid="email-input"
          />
          <Input
            label={t("form.phone")}
            name="phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            pattern="\+?[0-9 ().\-]{6,20}"
            data-testid="phone-input"
          />
          <Input
            label={t("login.password")}
            name="password"
            required
            type="password"
            autoComplete="new-password"
            minLength={8}
            data-testid="password-input"
          />
          <p id="password-hint" className="text-small-regular text-ui-fg-subtle">
            {t("register.passwordHint")}
          </p>
        </div>
        <ErrorMessage
          error={message?.state === "error" ? message.error : null}
          data-testid="register-error"
        />
        <span className="text-center text-ui-fg-base text-small-regular mt-6">
          {t("register.agree", { store: storeName() })}{" "}
          <LocalizedClientLink href="/privacy" className="underline">
            {t("register.privacy")}
          </LocalizedClientLink>{" "}
          {t("register.and")}{" "}
          <LocalizedClientLink href="/terms" className="underline">
            {t("register.terms")}
          </LocalizedClientLink>
          {t("register.agreeEnd")}
        </span>
        <SubmitButton className="w-full mt-6" data-testid="register-button">
          {t("register.join")}
        </SubmitButton>
      </form>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        {t("register.already")}{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
          className="underline"
        >
          {t("login.signIn")}
        </button>
        .
      </span>
    </div>
  )
}

export default Register
