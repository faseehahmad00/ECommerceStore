"use client"

import { useT } from "@lib/i18n"
import { resetPassword } from "@lib/data/customer"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useSearchParams } from "@lib/router/navigation"
import { useActionState } from "react"

const ResetPassword = () => {
  const t = useT()
  const searchParams = useSearchParams()
  const token = searchParams.get("token") || ""
  const email = searchParams.get("email") || ""
  const [message, formAction] = useActionState(resetPassword, null)

  if (!token || !email) {
    return (
      <div className="max-w-sm w-full text-center">
        <h1 className="text-large-semi uppercase mb-6">{t("reset.invalid")}</h1>
        <p className="mb-6 text-base-regular text-ui-fg-base">
          {t("reset.invalidBody")}
        </p>
        <LocalizedClientLink href="/account/forgot-password" className="underline">
          {t("reset.requestNew")}
        </LocalizedClientLink>
      </div>
    )
  }

  return (
    <div
      className="max-w-sm w-full flex flex-col items-center"
      data-testid="reset-password-page"
    >
      <h1 className="text-large-semi uppercase mb-6">{t("reset.title")}</h1>
      {message?.state === "success" ? (
        <div className="w-full text-center">
          <p className="mb-6 text-base-regular">
            {t("reset.done")}
          </p>
          <LocalizedClientLink href="/account" className="underline">
            {t("login.signIn")}
          </LocalizedClientLink>
        </div>
      ) : (
        <form className="w-full" action={formAction}>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="email" value={email} />
          <div className="flex flex-col w-full gap-y-2">
            <Input
              label={t("form.newPassword")}
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              data-testid="reset-password-input"
            />
            <Input
              label={t("form.confirmPassword")}
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              required
              data-testid="reset-password-confirm"
            />
          </div>
          <ErrorMessage
            error={message?.state === "error" ? message.error : null}
            data-testid="reset-error-message"
          />
          <SubmitButton data-testid="reset-submit" className="w-full mt-6">
            {t("reset.submit")}
          </SubmitButton>
        </form>
      )}
    </div>
  )
}

export default ResetPassword
