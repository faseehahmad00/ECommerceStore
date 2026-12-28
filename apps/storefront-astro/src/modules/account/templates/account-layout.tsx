import { useT } from "@lib/i18n"
import React from "react"

import UnderlineLink from "@modules/common/components/interactive-link"

import AccountNav from "../components/account-nav"
import { HttpTypes } from "@medusajs/types"

interface AccountLayoutProps {
  customer: HttpTypes.StoreCustomer | null
  children: React.ReactNode
}

const AccountLayout: React.FC<AccountLayoutProps> = ({
  customer,
  children,
}) => {
  const t = useT()
  return (
    <div className="flex-1 py-6 sm:py-10" data-testid="account-page">
      <div className="content-container mx-auto flex h-full max-w-5xl flex-col bg-white">
        <div className="grid grid-cols-1 gap-8 py-6 lg:grid-cols-[220px_1fr] lg:py-10">
          <div>{customer && <AccountNav customer={customer} />}</div>
          <div className="flex-1">{children}</div>
        </div>
        <div className="flex flex-col items-start justify-between gap-6 border-t border-grey-20 py-8 sm:flex-row sm:items-end">
          <div>
            <h3 className="mb-2 text-lg font-semibold text-grey-90">
              {t("account.help.title")}
            </h3>
            <span className="text-sm text-grey-60">
              {t("account.help.body")}
            </span>
          </div>
          <div>
            <UnderlineLink href="/contact">{t("account.help.contact")}</UnderlineLink>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AccountLayout
