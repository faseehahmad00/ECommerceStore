"use client"

import { Table, Text, clx } from "@modules/common/components/ui"
import { updateLineItem } from "@lib/data/cart"
import { trackInsight } from "@lib/insights/track"
import { useRouter } from "@lib/router/navigation"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { HttpTypes } from "@medusajs/types"
import CartItemSelect from "@modules/cart/components/cart-item-select"
import ErrorMessage from "@modules/checkout/components/error-message"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemPrice from "@modules/common/components/line-item-price"
import LineItemUnitPrice from "@modules/common/components/line-item-unit-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Spinner from "@modules/common/icons/spinner"
import Thumbnail from "@modules/products/components/thumbnail"
import { useLocale, useT } from "@lib/i18n"
import { urduTitle } from "@lib/util/translation-status"
import { useState } from "react"

type ItemProps = {
  item: HttpTypes.StoreCartLineItem
  type?: "full" | "preview"
  layout?: "table" | "card"
  currencyCode: string
}

const Item = ({
  item,
  type = "full",
  layout = "table",
  currencyCode,
}: ItemProps) => {
  const router = useRouter()
  const t = useT()
  const locale = useLocale()
  // Reviewed Urdu product name on /ur pages (the cart carries product metadata).
  const productTitle = (locale === "ur" && urduTitle(item.product)) || item.product_title
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const changeQuantity = async (quantity: number) => {
    if (!Number.isFinite(quantity) || quantity < 1) {
      return
    }
    setError(null)
    setUpdating(true)

    const previous = item.quantity
    await updateLineItem({
      lineId: item.id,
      quantity,
    })
      .then(() => {
        // The cart and checkout pages are server-rendered: reload their
        // totals, and tell the header cart about the new quantity.
        if (quantity !== previous) {
          trackInsight({
            type: quantity > previous ? "add_to_cart" : "remove_from_cart",
            product_handle: item.product_handle || undefined,
            product_id: item.product_id || undefined,
            variant_id: item.variant_id || undefined,
            quantity: Math.abs(quantity - previous),
            metadata: { line_id: item.id, source: "cart" },
          })
        }
        notifyCartUpdated()
        router.refresh()
      })
      .catch((err) => {
        setError(err?.message || t("cart.updateError"))
      })
      .finally(() => {
        setUpdating(false)
      })
  }

  const stock =
    typeof item.variant?.inventory_quantity === "number"
      ? item.variant.inventory_quantity
      : 99
  const maxQuantity = Math.max(1, Math.min(stock > 0 ? stock : 10, 20))

  const quantitySelect = (
    <div className="flex gap-2 items-center">
      <DeleteButton
        id={item.id}
        productHandle={item.product_handle}
        productId={item.product_id}
        variantId={item.variant_id}
        quantity={item.quantity}
        data-testid="product-delete-button"
      />
      <CartItemSelect
        value={item.quantity}
        onChange={(value) => {
          const next = parseInt(value.target.value, 10)
          if (!Number.isFinite(next) || next < 1) {
            return
          }
          changeQuantity(Math.min(next, maxQuantity))
        }}
        className="w-14 h-10 p-4"
        data-testid="product-select-button"
        aria-label={t("cart.quantity")}
      >
        {Array.from({ length: maxQuantity }, (_, i) => (
          <option value={i + 1} key={i + 1}>
            {i + 1}
          </option>
        ))}
      </CartItemSelect>
      {updating && <Spinner />}
    </div>
  )

  if (layout === "card" && type === "full") {
    return (
      <div
        className="flex gap-3 rounded-lg border border-grey-20 bg-white p-3"
        data-testid="product-row"
      >
        <LocalizedClientLink
          href={`/products/${item.product_handle}`}
          className="w-20 shrink-0"
        >
          <Thumbnail
            thumbnail={item.thumbnail}
            images={item.variant?.product?.images}
            size="square"
          />
        </LocalizedClientLink>
        <div className="min-w-0 flex-1 flex flex-col gap-2">
          <div>
            <Text
              className="txt-medium-plus text-ui-fg-base"
              data-testid="product-title"
            >
              {productTitle}
            </Text>
            <LineItemOptions
              variant={item.variant}
              data-testid="product-variant"
            />
            <div className="mt-1">
              <LineItemPrice
                item={item}
                style="tight"
                currencyCode={currencyCode}
                showCompareAt
              />
            </div>
          </div>
          {quantitySelect}
          <ErrorMessage error={error} data-testid="product-error-message" />
        </div>
      </div>
    )
  }

  return (
    <Table.Row className="w-full" data-testid="product-row">
      <Table.Cell className="!pl-0 p-4 w-24">
        <LocalizedClientLink
          href={`/products/${item.product_handle}`}
          className={clx("flex", {
            "w-16": type === "preview",
            "small:w-24 w-12": type === "full",
          })}
        >
          <Thumbnail
            thumbnail={item.thumbnail}
            images={item.variant?.product?.images}
            size="square"
          />
        </LocalizedClientLink>
      </Table.Cell>

      <Table.Cell className="text-start">
        <Text
          className="txt-medium-plus text-ui-fg-base"
          data-testid="product-title"
        >
          {productTitle}
        </Text>
        <LineItemOptions variant={item.variant} data-testid="product-variant" />
      </Table.Cell>

      {type === "full" && (
        <Table.Cell>
          {quantitySelect}
          <ErrorMessage error={error} data-testid="product-error-message" />
        </Table.Cell>
      )}

      {type === "full" && (
        <Table.Cell className="hidden small:table-cell">
          <LineItemUnitPrice
            item={item}
            style="tight"
            currencyCode={currencyCode}
          />
        </Table.Cell>
      )}

      <Table.Cell className="!pr-0">
        <span
          className={clx("!pr-0", {
            "flex flex-col items-end h-full justify-center": type === "preview",
          })}
        >
          {type === "preview" ? (
            <span className="flex gap-x-1 items-baseline">
              <Text className="text-ui-fg-muted">{item.quantity}x </Text>
              <LineItemPrice
                item={item}
                style="tight"
                currencyCode={currencyCode}
                showCompareAt={false}
              />
            </span>
          ) : (
            <LineItemPrice
              item={item}
              style="tight"
              currencyCode={currencyCode}
            />
          )}
        </span>
      </Table.Cell>
    </Table.Row>
  )
}

export default Item
