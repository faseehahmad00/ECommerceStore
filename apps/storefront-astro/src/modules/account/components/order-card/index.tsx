import { LOCALE_BCP47 } from "@lib/router/locale"
import { useLocale, useT, type MessageKey } from "@lib/i18n"
import { Button } from "@modules/common/components/ui"
import { useMemo } from "react"

import Thumbnail from "@modules/products/components/thumbnail"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { convertToLocale } from "@lib/util/money"
import { storefrontOrderStatus } from "@lib/util/order-status"
import { HttpTypes } from "@medusajs/types"

type OrderCardProps = {
  order: HttpTypes.StoreOrder
}

const OrderCard = ({ order }: OrderCardProps) => {
  const t = useT()
  const locale = useLocale()
  const numberOfLines = useMemo(() => {
    return (
      order.items?.reduce((acc, item) => {
        return acc + item.quantity
      }, 0) ?? 0
    )
  }, [order])

  const numberOfProducts = useMemo(() => {
    return order.items?.length ?? 0
  }, [order])

  const status = storefrontOrderStatus(order)
  const badgeClass =
    status === "Shipped"
      ? "bg-emerald-50 text-emerald-800"
      : status === "Canceled" || status === "Refunded"
        ? "bg-rose-50 text-rose-800"
        : "bg-amber-50 text-amber-900"

  return (
    <div className="bg-white flex flex-col" data-testid="order-card">
      <div className="mb-1 flex items-center justify-between gap-3">
        <div className="uppercase text-large-semi">
          #<span data-testid="order-display-id">{order.display_id}</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
          data-testid="order-status-badge"
        >
          {t(`order.status.${status}` as MessageKey)}
        </span>
      </div>
      <div className="flex items-center divide-x rtl:divide-x-reverse divide-gray-200 text-small-regular text-ui-fg-base">
        <span className="pe-2" data-testid="order-created-at">
          {new Date(order.created_at).toLocaleDateString(LOCALE_BCP47[locale], { dateStyle: "medium", numberingSystem: "latn" })}
        </span>
        <span className="px-2" data-testid="order-amount" dir="ltr">
          {convertToLocale({
            amount: order.total,
            currency_code: order.currency_code,
          })}
        </span>
        <span className="ps-2">
          {numberOfLines > 1
            ? t("orders.items", { count: numberOfLines })
            : t("orders.item")}
        </span>
      </div>
      <div className="grid grid-cols-2 small:grid-cols-4 gap-4 my-4">
        {order.items?.slice(0, 3).map((i) => {
          return (
            <div
              key={i.id}
              className="flex flex-col gap-y-2"
              data-testid="order-item"
            >
              <Thumbnail thumbnail={i.thumbnail} images={[]} size="full" />
              <div className="flex items-center text-small-regular text-ui-fg-base">
                <span
                  className="text-ui-fg-base font-semibold"
                  data-testid="item-title"
                >
                  {i.title}
                </span>
                <span className="ms-2">x</span>
                <span data-testid="item-quantity">{i.quantity}</span>
              </div>
            </div>
          )
        })}
        {numberOfProducts > 4 && (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <span className="text-small-regular text-ui-fg-base">
              + {numberOfLines - 4}
            </span>
            <span className="text-small-regular text-ui-fg-base">{t("orders.more")}</span>
          </div>
        )}
      </div>
      <div className="flex justify-end">
        <LocalizedClientLink href={`/account/orders/details/${order.id}`}>
          <Button data-testid="order-details-link" variant="secondary">
            {t("orders.details")}
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default OrderCard
