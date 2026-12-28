import { useT } from "@lib/i18n"
import { retrieveCustomer } from "@lib/data/customer"
import { useServerData } from "@lib/hooks/use-server-data"
import type { HttpTypes } from "@medusajs/types"
import AddressBook from "@modules/account/components/address-book"
import ForgotPassword from "@modules/account/components/forgot-password"
import OrderOverview from "@modules/account/components/order-overview"
import Overview from "@modules/account/components/overview"
import ProfileBillingAddress from "@modules/account/components/profile-billing-address"
import ProfileEmail from "@modules/account/components/profile-email"
import ProfileName from "@modules/account/components/profile-name"
import ProfilePassword from "@modules/account/components/profile-password"
import ProfilePhone from "@modules/account/components/profile-phone"
import ResetPassword from "@modules/account/components/reset-password"
import TransferRequestForm from "@modules/account/components/transfer-request-form"
import VerifyAccount from "@modules/account/components/verify-account"
import Divider from "@modules/common/components/divider"
import OrderDetailsTemplate from "@modules/order/templates/order-details-template"

import AccountLayout from "./account-layout"
import LoginTemplate from "./login-template"

export type AccountView =
  | "overview"
  | "profile"
  | "addresses"
  | "orders"
  | "order"
  | "login"
  | "forgot-password"
  | "reset-password"
  | "verify"

type AccountAppProps = {
  view: AccountView
  customer: HttpTypes.StoreCustomer | null
  orders?: HttpTypes.StoreOrder[] | null
  order?: HttpTypes.StoreOrder | null
  region?: HttpTypes.StoreRegion | null
  regions?: HttpTypes.StoreRegion[] | null
}

const Intro = ({ title, body }: { title: string; body: string }) => (
  <div className="mb-8 flex flex-col gap-y-3">
    <h1 className="text-2xl font-semibold text-grey-90">{title}</h1>
    <p className="text-sm leading-6 text-grey-60">{body}</p>
  </div>
)

/**
 * The account area as one island. The customer is re-read after profile or
 * address edits (router.refresh) so the page updates in place.
 */
export default function AccountApp({
  view,
  customer: initialCustomer,
  orders,
  order,
  region,
  regions,
}: AccountAppProps) {
  const t = useT()
  const [customer] = useServerData(initialCustomer, () => retrieveCustomer({ cache: "no-store" }))

  if (view === "forgot-password" || view === "reset-password" || view === "verify") {
    return (
      <div className="flex w-full justify-center px-4 py-12 sm:px-8">
        {view === "forgot-password" ? <ForgotPassword /> : view === "reset-password" ? <ResetPassword /> : <VerifyAccount />}
      </div>
    )
  }

  if (!customer || view === "login") {
    return (
      <AccountLayout customer={null}>
        <LoginTemplate />
      </AccountLayout>
    )
  }

  let content: React.ReactNode = null
  switch (view) {
    case "overview":
      content = <Overview customer={customer} orders={orders ?? null} />
      break
    case "profile":
      content = (
        <div className="w-full" data-testid="profile-page-wrapper">
          <Intro
            title={t("account.profile.title")}
            body={t("account.profile.body")}
          />
          <div className="flex w-full flex-col gap-y-8">
            <ProfileName customer={customer} />
            <Divider />
            <ProfileEmail customer={customer} />
            <Divider />
            <ProfilePhone customer={customer} />
            <Divider />
            <ProfilePassword customer={customer} />
            <Divider />
            <ProfileBillingAddress customer={customer} regions={regions ?? []} />
          </div>
        </div>
      )
      break
    case "addresses":
      content = region ? (
        <div className="w-full" data-testid="addresses-page-wrapper">
          <Intro
            title={t("account.addresses.title")}
            body={t("account.addresses.body")}
          />
          <AddressBook customer={customer} region={region} />
        </div>
      ) : null
      break
    case "orders":
      content = (
        <div className="w-full" data-testid="orders-page-wrapper">
          <Intro title={t("account.orders.title")} body={t("account.orders.body")} />
          <OrderOverview orders={orders ?? []} />
          <Divider className="mb-8 mt-8" />
          <TransferRequestForm />
        </div>
      )
      break
    case "order":
      content = order ? <OrderDetailsTemplate order={order} /> : null
      break
  }

  return <AccountLayout customer={customer}>{content}</AccountLayout>
}
