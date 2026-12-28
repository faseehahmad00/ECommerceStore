import { useT } from "@lib/i18n"
import { convertToLocale } from "@lib/util/money"
import { resolveTaxRate } from "@lib/util/tax-label"
import { HttpTypes } from "@medusajs/types"

type OrderSummaryProps = {
  order: HttpTypes.StoreOrder
}

const OrderSummary = ({ order }: OrderSummaryProps) => {
  const t = useT()
  const getAmount = (amount?: number | null) => {
    if (amount == null) {
      return convertToLocale({
        amount: 0,
        currency_code: order.currency_code,
      })
    }

    return convertToLocale({
      amount,
      currency_code: order.currency_code,
    })
  }

  const itemSubtotal = order.item_subtotal ?? order.subtotal ?? 0
  // Before tax, like the item amounts: tax has its own line.
  const shipping = order.shipping_subtotal ?? order.shipping_total ?? 0
  const discount = order.discount_total ?? 0
  const tax = order.tax_total ?? 0
  const total = order.total ?? itemSubtotal + shipping + tax - discount
  const taxRate = resolveTaxRate(order.items, order.shipping_methods)
  const taxLabel =
    typeof taxRate === "number" && Number.isFinite(taxRate) && taxRate > 0
      ? t("totals.taxRate", { rate: taxRate })
      : t("totals.tax")
  const paidAtPlacement =
    order.payment_collections?.[0]?.payments?.[0]?.amount ??
    order.payment_collections?.[0]?.amount ??
    null
  const showPlacementTotal =
    paidAtPlacement != null &&
    Number.isFinite(paidAtPlacement) &&
    Math.abs(paidAtPlacement - total) > 0.009

  return (
    <div>
      <h2 className="text-base-semi">{t("orderSummary.title")}</h2>
      <div className="text-small-regular text-ui-fg-base my-2">
        <div className="flex items-center justify-between text-base-regular text-ui-fg-base mb-2">
          <span>{t("orderSummary.subtotal")}</span>
          <span data-testid="order-item-subtotal">{getAmount(itemSubtotal)}</span>
        </div>
        <div className="flex flex-col gap-y-1">
          {discount > 0 && (
            <div className="flex items-center justify-between">
              <span>{t("totals.discount")}</span>
              <span dir="ltr">- {getAmount(discount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span>{t("totals.shipping")}</span>
            <span data-testid="order-shipping-total">
              {shipping === 0 ? t("totals.free") : getAmount(shipping)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>{taxLabel}</span>
            <span data-testid="order-tax-total">{getAmount(tax)}</span>
          </div>
        </div>
        <div className="h-px w-full border-b border-gray-200 border-dashed my-4" />
        <div className="flex items-center justify-between text-base-regular text-ui-fg-base mb-2">
          <span>{showPlacementTotal ? t("orderSummary.currentTotal") : t("totals.total")}</span>
          <span data-testid="order-grand-total">{getAmount(total)}</span>
        </div>
        {showPlacementTotal ? (
          <div className="flex items-center justify-between text-base-regular text-ui-fg-subtle mb-2">
            <span>{t("orderSummary.paidAtPlacement")}</span>
            <span data-testid="order-placement-total">
              {getAmount(paidAtPlacement)}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default OrderSummary
