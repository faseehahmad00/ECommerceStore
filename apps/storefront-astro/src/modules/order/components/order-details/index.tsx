import { useLocale, useT, type MessageKey } from "@lib/i18n"
import { promotionDisplayLabel } from "@lib/util/bank-transfer"
import {
  formatDateTime,
  orderPostexStatus,
  orderCustomCourier,
  orderTrackingLabels,
  storefrontOrderStatus,
} from "@lib/util/order-status"
import { buyerEmail } from "@lib/util/guest-email"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@modules/common/components/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
  showStatus?: boolean
  revealPersonal?: boolean
}

const maskEmail = (email?: string | null) => {
  if (!email) return null
  const [user, domain] = email.split("@")
  if (!domain) return "***"
  return `${user.slice(0, 1)}***@${domain}`
}

const OrderDetails = ({
  order,
  showStatus,
  revealPersonal = false,
}: OrderDetailsProps) => {
  const t = useT()
  const status = storefrontOrderStatus(order)
  const locale = useLocale()
  const statusLabel = t(`order.status.${status}` as MessageKey)
  const tracking = orderTrackingLabels(order)
  const courierStatus = orderCustomCourier(order) ? null : orderPostexStatus(order)

  const providerId =
    order.payment_collections?.[0]?.payment_sessions?.[0]?.provider_id ||
    order.payment_collections?.[0]?.payments?.[0]?.provider_id ||
    ""
  const isBankTransfer = order.metadata?.payment_method === "bank_transfer"
  const isCod =
    !isBankTransfer &&
    (providerId.includes("system_default") || !providerId)
  // Prefer payment amount captured at placement so post-return order.total
  // does not rewrite the COD "pay the rider" figure (NEW-7 / #12).
  const paidAtPlacement =
    order.payment_collections?.[0]?.payments?.[0]?.amount ??
    order.payment_collections?.[0]?.amount ??
    null
  const codAmount = paidAtPlacement ?? order.total ?? 0
  const amountLabel = convertToLocale({
    amount: codAmount,
    currency_code: order.currency_code,
  })

  const paymentLabel =
    status === "Canceled" || status === "Refunded"
      ? status === "Refunded"
        ? t("orderDetails.refunded")
        : t("orderDetails.canceledNoPay")
      : isBankTransfer
        ? t("orderDetails.prepaid", { amount: amountLabel })
        : isCod
          ? t("orderDetails.cod", { amount: amountLabel })
          : t("orderDetails.paid")

  const email = buyerEmail(order.email)
  const emailDisplay = revealPersonal ? email : maskEmail(email)
  const promotions = (order as { promotions?: Array<{ code?: string | null }> })
    .promotions

  return (
    <div>
      <Text>
        {status === "Shipped"
          ? t("orderDetails.shipped")
          : status === "Canceled"
            ? t("orderDetails.canceled")
            : status === "Refunded"
              ? t("orderDetails.wasRefunded")
              : t("orderDetails.placed")}
        {emailDisplay ? (
          <>
            {" "}
            {t("orderDetails.for")}{" "}
            <span dir="ltr"
              className="text-ui-fg-medium-plus font-semibold break-all"
              data-testid="order-email"
            >
              {emailDisplay}
            </span>
          </>
        ) : null}
        {locale === "ur" ? "۔" : "."}
      </Text>
      <Text className="mt-2" data-testid="order-status-banner">
        {t("orderDetails.status")} <strong>{statusLabel}</strong>
      </Text>
      {status === "Processing" && (
        <Text className="mt-2 text-ui-fg-subtle">
          {emailDisplay ? t("orderDetails.sentEmail") : t("orderDetails.received")}
        </Text>
      )}
      <Text className="mt-2">
        {t("orderDetails.date")}{" "}
        <span data-testid="order-date" dir="ltr">
          {formatDateTime(order.created_at)}
        </span>
      </Text>
      <Text className="mt-2 text-ui-fg-interactive">
        {t("orderDetails.number")} <span data-testid="order-id">{order.display_id}</span>
      </Text>

      <div className="flex flex-col gap-y-2 text-compact-small mt-4">
        {(showStatus ?? true) && (
          <>
            <Text>
              {t("orderDetails.orderStatus")}{" "}
              <span className="text-ui-fg-subtle" data-testid="order-status">
                {statusLabel}
              </span>
            </Text>
            <Text>
              {t("orderDetails.payment")}{" "}
              <span
                className="text-ui-fg-subtle"
                data-testid="order-payment-status"
              >
                {paymentLabel}
              </span>
            </Text>
          </>
        )}
        {(tracking.length > 0 || courierStatus) && (
          <div data-testid="order-tracking" className="mt-1">
            <Text className="font-semibold">{t("orderDetails.track")}</Text>
            {courierStatus ? (
              <Text className="mt-1 text-ui-fg-subtle" data-testid="order-courier-status">
                {t("orderDetails.courier", { status: courierStatus })}
              </Text>
            ) : null}
            {tracking.length > 0 ? (
              <ul className="mt-1 list-disc ps-5">
                {tracking.map((tr) => (
                  <li key={tr.tracking_number}>
                    {tr.courier ? <span className="font-medium">{tr.courier} · </span> : null}
                    {tr.tracking_url ? (
                      <a
                        href={tr.tracking_url}
                        className="underline text-ui-fg-interactive"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("orderDetails.trackNumber", { number: tr.tracking_number })}
                      </a>
                    ) : (
                      t("orderDetails.trackingId", { number: tr.tracking_number })
                    )}
                    {tr.courier_status ? (
                      <span className="text-ui-fg-subtle">
                        {" "}
                        ({tr.courier_status})
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <Text className="mt-1 text-ui-fg-subtle">
                {t("orderDetails.trackingSoon")}
              </Text>
            )}
          </div>
        )}
        {status === "Processing" && tracking.length === 0 && !courierStatus && (
          <div data-testid="order-tracking-pending" className="mt-1">
            <Text className="font-semibold">{t("orderDetails.track")}</Text>
            <Text className="mt-1 text-ui-fg-subtle">
              {emailDisplay ? t("orderDetails.trackingPending") : t("orderDetails.trackingSoon")}
            </Text>
          </div>
        )}
        {revealPersonal && promotions?.length ? (
          <Text data-testid="order-promotions">
            {promotions.length > 1
              ? t("orderDetails.vouchers")
              : t("orderDetails.voucher")}{" "}
            {promotions
              .map((p) => p.code)
              .filter(Boolean)
              .map((code) => promotionDisplayLabel(code))
              .join(", ")}
          </Text>
        ) : null}
      </div>
    </div>
  )
}

export default OrderDetails
