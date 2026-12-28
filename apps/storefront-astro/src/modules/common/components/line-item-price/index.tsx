import { useT } from "@lib/i18n"
import { getPercentageDiff } from "@lib/util/get-percentage-diff"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@modules/common/components/ui"

type LineItemPriceProps = {
  item: HttpTypes.StoreCartLineItem | HttpTypes.StoreOrderLineItem
  style?: "default" | "tight"
  currencyCode: string
  /** When false, only the final line total is shown (checkout/cart preview). */
  showCompareAt?: boolean
}

const LineItemPrice = ({
  item,
  style = "default",
  currencyCode,
  showCompareAt = true,
}: LineItemPriceProps) => {
  const t = useT()
  // Prefer ex-tax amounts so line prices match the catalog (e.g. 189),
  // with tax shown separately in cart/order totals.
  const currentPrice =
    item.subtotal ??
    (typeof item.unit_price === "number"
      ? item.unit_price * item.quantity
      : null) ??
    item.total ??
    0
  const originalPrice =
    item.original_subtotal ?? item.original_total ?? currentPrice
  const hasReducedPrice =
    showCompareAt && currentPrice < originalPrice

  return (
    <div className="flex flex-col gap-x-2 text-ui-fg-subtle items-end">
      <div className="text-start">
        {hasReducedPrice && (
          <>
            <p>
              {style === "default" && (
                <span className="text-ui-fg-subtle">{t("product.original")}</span>
              )}
              <span
                className="line-through text-ui-fg-muted"
                data-testid="product-original-price"
              >
                {convertToLocale({
                  amount: originalPrice,
                  currency_code: currencyCode,
                })}
              </span>
            </p>
            {style === "default" && (
              <span className="text-ui-fg-interactive">
                -{getPercentageDiff(originalPrice, currentPrice || 0)}%
              </span>
            )}
          </>
        )}
        <span
          className={clx("text-base-regular", {
            "text-ui-fg-interactive": hasReducedPrice,
          })}
          data-testid="product-price"
        >
          {convertToLocale({
            amount: currentPrice,
            currency_code: currencyCode,
          })}
        </span>
      </div>
    </div>
  )
}

export default LineItemPrice
