import { useT } from "@lib/i18n"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@modules/common/components/ui"

type LineItemUnitPriceProps = {
  item: HttpTypes.StoreCartLineItem | HttpTypes.StoreOrderLineItem
  style?: "default" | "tight"
  currencyCode: string
}

const LineItemUnitPrice = ({
  item,
  style = "default",
  currencyCode,
}: LineItemUnitPriceProps) => {
  const t = useT()
  const qty = item.quantity || 1
  // Prefer ex-tax so unit price matches the product page (tax is a separate line).
  const lineSubtotal =
    item.subtotal ??
    (typeof item.unit_price === "number" ? item.unit_price * qty : null) ??
    item.total ??
    0
  const originalLine =
    item.original_subtotal ?? item.original_total ?? lineSubtotal
  const unitPrice = lineSubtotal / qty
  const originalUnit = originalLine / qty
  const hasReducedPrice = lineSubtotal < originalLine

  const percentage_diff = Math.round(
    ((originalLine - lineSubtotal) / originalLine) * 100
  )

  return (
    <div className="flex flex-col text-ui-fg-muted justify-center h-full">
      {hasReducedPrice && (
        <>
          <p>
            {style === "default" && (
              <span className="text-ui-fg-muted">{t("product.original")}</span>
            )}
            <span
              className="line-through"
              data-testid="product-unit-original-price"
            >
              {convertToLocale({
                amount: originalUnit,
                currency_code: currencyCode,
              })}
            </span>
          </p>
          {style === "default" && (
            <span className="text-ui-fg-interactive">-{percentage_diff}%</span>
          )}
        </>
      )}
      <span
        className={clx("text-base-regular", {
          "text-ui-fg-interactive": hasReducedPrice,
        })}
        data-testid="product-unit-price"
      >
        {convertToLocale({
          amount: unitPrice,
          currency_code: currencyCode,
        })}
      </span>
    </div>
  )
}

export default LineItemUnitPrice
