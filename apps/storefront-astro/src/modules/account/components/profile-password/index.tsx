"use client"

import { useT } from "@lib/i18n"
import React from "react"
import Input from "@modules/common/components/input"
import AccountInfo from "../account-info"
import { HttpTypes } from "@medusajs/types"
import { updateCustomerPassword } from "@lib/data/customer"

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

const ProfilePassword: React.FC<MyInformationProps> = ({
  customer: _customer,
}) => {
  const t = useT()
  const [successState, setSuccessState] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | undefined>()

  const updatePassword = async (formData: FormData) => {
    setErrorMessage(undefined)
    const result = await updateCustomerPassword(formData)
    if (result.state === "error") {
      setSuccessState(false)
      setErrorMessage(result.error)
      return
    }
    setSuccessState(true)
  }

  const clearState = () => {
    setSuccessState(false)
    setErrorMessage(undefined)
  }

  return (
    <form
      action={updatePassword}
      onReset={() => clearState()}
      className="w-full"
    >
      <AccountInfo
        label={t("login.password")}
        currentInfo={
          <span>{t("profile.passwordHidden")}</span>
        }
        isSuccess={successState}
        isError={Boolean(errorMessage)}
        errorMessage={errorMessage}
        clearState={clearState}
        data-testid="account-password-editor"
      >
        <div className="grid grid-cols-2 gap-4">
          <Input
            label={t("form.oldPassword")}
            name="old_password"
            required
            type="password"
            autoComplete="current-password"
            data-testid="old-password-input"
          />
          <Input
            label={t("form.newPassword")}
            type="password"
            name="new_password"
            required
            minLength={8}
            autoComplete="new-password"
            data-testid="new-password-input"
          />
          <Input
            label={t("form.confirmPassword")}
            type="password"
            name="confirm_password"
            required
            minLength={8}
            autoComplete="new-password"
            data-testid="confirm-password-input"
          />
          <p className="col-span-2 text-small-regular text-ui-fg-subtle">
            {t("register.passwordHint")}
          </p>
        </div>
      </AccountInfo>
    </form>
  )
}

export default ProfilePassword
