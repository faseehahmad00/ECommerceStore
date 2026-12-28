"use client"

import { useT } from "@lib/i18n"
import { requestPasswordReset } from "@lib/data/customer"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useActionState } from "react"

const ForgotPassword = () => {
  const t = useT()
  const [message, formAction] = useActionState(requestPasswordReset, null)

  return (
    <div
      className="max-w-sm w-full flex flex-col items-center"
      data-testid="forgot-password-page"
    >
      <h1 className="text-large-semi uppercase mb-6">{t("forgot.title")}</h1>
      <p className="text-center text-base-regular text-ui-fg-base mb-8">
        {t("forgot.body")}
      </p>
      {message?.state === "success" ? (
        <div className="w-full mb-6 text-center text-base-regular text-ui-fg-base bg-ui-bg-subtle border border-ui-border-base rounded-rounded p-4">
          {t("forgot.sent")}
        </div>
      ) : (
        <form className="w-full" action={formAction}>
          <Input
            label={t("login.email")}
            name="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
            data-testid="forgot-email-input"
          />
          <ErrorMessage
            error={message?.state === "error" ? message.error : null}
            data-testid="forgot-error-message"
          />
          <SubmitButton data-testid="forgot-submit" className="w-full mt-6">
            {t("forgot.send")}
          </SubmitButton>
        </form>
      )}
      <LocalizedClientLink
        href="/account"
        className="underline text-small-regular mt-6"
      >
        {t("forgot.back")}
      </LocalizedClientLink>
    </div>
  )
}

export default ForgotPassword
