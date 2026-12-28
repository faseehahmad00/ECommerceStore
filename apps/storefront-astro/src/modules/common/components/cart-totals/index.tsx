"use client"

import { convertToLocale } from "@lib/util/money"
import { useT } from "@lib/i18n"
import { resolveTaxRate } from "@lib/util/tax-label"
import React from "react"

type TaxLine = { rate?: number | null }

type CartTotalsProps = {
  totals: {
    total?: number | null
    subtotal?: number | null
    tax_total?: number | null
    currency_code: string
    item_subtotal?: number | null
    shipping_subtotal?: number | null
    shipping_total?: number | null
    discount_subtotal?: number | null
    /** Product-line discounts only (excludes free-shipping promo amount). */
    item_discount_total?: number | null
    discount_total?: number | null
    items?: { tax_lines?: TaxLine[] | null }[] | null
    shipping_methods?: { id?: string; tax_lines?: TaxLine[] | null }[] | null
  }
}

const CartTotals: React.FC<CartTotalsProps> = ({ totals }) => {
  const t = useT()
  const {
    currency_code,
    total,
    tax_total,
    item_subtotal,
    shipping_subtotal,
    shipping_total,
    discount_subtotal,
    item_discount_total,
    discount_total,
    items,
    shipping_methods,
  } = totals
  const taxRate = resolveTaxRate(items, shipping_methods)
  const taxLabel =
    typeof taxRate === "number" && Number.isFinite(taxRate) && taxRate > 0
      ? t("totals.taxRate", { rate: taxRate })
      : t("totals.tax")

  // Before tax, like the item amounts: tax has its own line.
  const hasShippingMethod = (shipping_methods?.length ?? 0) > 0
  const shippingAmount = hasShippingMethod ? (shipping_subtotal ?? shipping_total ?? 0) : 0
  const itemAmount = item_subtotal ?? 0
  // Product discounts only: free delivery already shows as "Shipping: Free".
  const discountAmount = item_discount_total ?? discount_subtotal ?? discount_total ?? 0
  const taxAmount = tax_total ?? 0
  const displayTotal = total ?? itemAmount + shippingAmount + taxAmount - discountAmount
  const shippingLabel = !hasShippingMethod
    ? t("totals.atCheckout")
    : shippingAmount === 0
      ? t("totals.free")
      : convertToLocale({ amount: shippingAmount, currency_code })

  return (
    <div>
      <div className="flex flex-col gap-y-2 txt-medium text-ui-fg-subtle ">
        <div className="flex items-center justify-between">
          <span>{t("totals.subtotal")}</span>
          <span data-testid="cart-subtotal" data-value={itemAmount}>
            {convertToLocale({ amount: itemAmount, currency_code })}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>{t("totals.shipping")}</span>
          <span data-testid="cart-shipping" data-value={shippingAmount}>
            {shippingLabel}
          </span>
        </div>
        {!!discountAmount && (
          <div className="flex items-center justify-between">
            <span>{t("totals.discount")}</span>
            <span
              className="text-ui-fg-interactive"
              data-testid="cart-discount"
              data-value={discountAmount}
              dir="ltr"
            >
              -{" "}
              {convertToLocale({
                amount: discountAmount,
                currency_code,
              })}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="flex gap-x-1 items-center ">{taxLabel}</span>
          <span data-testid="cart-taxes" data-value={taxAmount}>
            {convertToLocale({ amount: taxAmount, currency_code })}
          </span>
        </div>
      </div>
      <div className="h-px w-full border-b border-gray-200 my-4" />
      <div className="flex items-center justify-between text-ui-fg-base mb-2 txt-medium ">
        <span>{t("totals.total")}</span>
        <span
          className="txt-xlarge-plus"
          data-testid="cart-total"
          data-value={displayTotal}
        >
          {convertToLocale({ amount: displayTotal, currency_code })}
        </span>
      </div>
      <div className="h-px w-full border-b border-gray-200 mt-4" />
    </div>
  )
}

export default CartTotals
