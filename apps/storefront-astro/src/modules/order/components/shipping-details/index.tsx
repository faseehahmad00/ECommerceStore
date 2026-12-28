import { useT } from "@lib/i18n"
import { buyerEmail } from "@lib/util/guest-email"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { Heading, Text } from "@modules/common/components/ui"

import Divider from "@modules/common/components/divider"

type ShippingDetailsProps = {
  order: HttpTypes.StoreOrder
  revealPersonal?: boolean
}

const maskPhone = (phone?: string | null) => {
  if (!phone) return "—"
  const digits = phone.replace(/\D/g, "")
  if (digits.length < 4) return "***"
  return `***${digits.slice(-4)}`
}

const ShippingDetails = ({
  order,
  revealPersonal = false,
}: ShippingDetailsProps) => {
  const t = useT()
  const address = order.shipping_address
  const email = buyerEmail(order.email)
  const addressLine = [address?.address_1, address?.address_2]
    .filter(Boolean)
    .join(", ")
  const cityLine = [address?.postal_code, address?.city]
    .filter(Boolean)
    .join(", ")

  return (
    <div>
      <Heading level="h2" className="flex flex-row text-3xl-regular my-6">
        {t("shippingDetails.title")}
      </Heading>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-x-8">
        <div
          className="flex flex-col"
          data-testid="shipping-address-summary"
        >
          <Text className="txt-medium-plus text-ui-fg-base mb-1">
            {t("shippingDetails.address")}
          </Text>
          {revealPersonal ? (
            <>
              <Text className="txt-medium text-ui-fg-subtle">
                {[address?.first_name, address?.last_name]
                  .filter(Boolean)
                  .join(" ")}
              </Text>
              <Text className="txt-medium text-ui-fg-subtle">{addressLine}</Text>
              <Text className="txt-medium text-ui-fg-subtle">{cityLine}</Text>
              <Text className="txt-medium text-ui-fg-subtle">
                {address?.country_code?.toUpperCase()}
              </Text>
            </>
          ) : (
            <>
              <Text className="txt-medium text-ui-fg-subtle">{t("shippingDetails.customer")}</Text>
              <Text className="txt-medium text-ui-fg-subtle">
                {t("shippingDetails.hidden")}
              </Text>
            </>
          )}
        </div>

        <div
          className="flex flex-col"
          data-testid="shipping-contact-summary"
        >
          <Text className="txt-medium-plus text-ui-fg-base mb-1">{t("shippingDetails.contact")}</Text>
          <Text className="txt-medium text-ui-fg-subtle">
            <bdi dir="ltr">{revealPersonal ? address?.phone : maskPhone(address?.phone)}</bdi>
          </Text>
          <Text className="txt-medium text-ui-fg-subtle break-all">
            {revealPersonal
              ? email
              : email
                ? `${email.slice(0, 1)}***@${email.split("@")[1] || ""}`
                : "—"}
          </Text>
        </div>

        <div
          className="flex flex-col"
          data-testid="shipping-method-summary"
        >
          <Text className="txt-medium-plus text-ui-fg-base mb-1">{t("shippingDetails.method")}</Text>
          <Text className="txt-medium text-ui-fg-subtle">
            {(order.shipping_methods?.[0] as { name?: string })?.name} (
            {convertToLocale({
              amount: order.shipping_methods?.[0]?.total ?? 0,
              currency_code: order.currency_code,
            })}
            )
          </Text>
        </div>
      </div>
      <Divider className="mt-8" />
    </div>
  )
}

export default ShippingDetails
