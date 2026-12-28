"use client"

import { useIntersection } from "@lib/hooks/use-in-view"
import { trackInsight } from "@lib/insights/track"
import { storeCountry, whatsappHref } from "@lib/store-config"
import { notifyCartPending, notifyCartUpdated } from "@lib/util/cart-events"
import { isVariantInStock } from "@lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@modules/common/components/ui"
import Divider from "@modules/common/components/divider"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import isEqual from "lodash/isEqual.js"
import { useParams, usePathname, useRouter } from "@lib/router/navigation"
import { useT } from "@lib/i18n"
import { FormEvent, useEffect, useMemo, useRef, useState } from "react"
import ProductPrice from "../product-price"
import MobileActions from "./mobile-actions"

type ProductActionsProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  disabled?: boolean
}

const optionsAsKeymap = (
  variantOptions: HttpTypes.StoreProductVariant["options"]
) => {
  return variantOptions?.reduce((acc: Record<string, string>, varopt) => {
    if (varopt.option_id) acc[varopt.option_id] = varopt.value
    return acc
  }, {})
}

const variantPrice = (v: HttpTypes.StoreProductVariant) =>
  v.calculated_price?.calculated_amount ?? Number.POSITIVE_INFINITY

const cheapest = (variants: HttpTypes.StoreProductVariant[]) =>
  variants.reduce<HttpTypes.StoreProductVariant | undefined>(
    (min, v) => (!min || variantPrice(v) < variantPrice(min) ? v : min),
    undefined
  )

/**
 * The size selected when the page opens: the cheapest one in stock, so the
 * page opens on the same price the product card and search results show.
 */
const getDefaultVariant = (product: HttpTypes.StoreProduct) => {
  const variants = product.variants ?? []
  return cheapest(variants.filter(isVariantInStock)) ?? cheapest(variants)
}

function findVariantByOptions(
  product: HttpTypes.StoreProduct,
  options: Record<string, string | undefined>
) {
  const byOptions = product.variants?.find((variant) => {
    const variantOptions = optionsAsKeymap(variant.options)
    return isEqual(variantOptions, options)
  })
  if (byOptions) {
    return byOptions
  }

  // Fallback when variant.options is empty/stale: match titles to selected values.
  const selectedValues = Object.values(options).filter(Boolean) as string[]
  if (!selectedValues.length) {
    return undefined
  }

  return product.variants?.find((variant) => {
    const title = variant.title?.trim()
    if (!title) {
      return false
    }
    return selectedValues.every(
      (value) => title === value || title.includes(value)
    )
  })
}

export default function ProductActions({
  product,
  disabled,
}: ProductActionsProps) {
  const router = useRouter()
  const pathname = usePathname()
  const urlApplied = useRef(false)
  const defaultVariantId = useMemo(() => getDefaultVariant(product)?.id, [product])
  const [options, setOptions] = useState<Record<string, string | undefined>>(
    () => optionsAsKeymap(getDefaultVariant(product)?.options ?? null) ?? {}
  )
  const [isAdding, setIsAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)
  const [addSuccess, setAddSuccess] = useState(false)
  const countryCode = useParams().countryCode as string
  const t = useT()

  const selectedVariant = useMemo(
    () => findVariantByOptions(product, options),
    [product, options]
  )

  const setOptionValue = (optionId: string, value: string) => {
    setOptions((prev) => ({
      ...prev,
      [optionId]: value,
    }))
  }

  const isValidVariant = Boolean(selectedVariant)

  // Apply ?v_id= once on mount only — never let a late URL sync overwrite taps.
  useEffect(() => {
    if (urlApplied.current) {
      return
    }
    urlApplied.current = true

    const variantId = new URLSearchParams(window.location.search).get("v_id")
    if (!variantId) {
      return
    }

    const variant = product.variants?.find((v) => v.id === variantId)
    if (!variant) {
      return
    }

    const fromOptions = optionsAsKeymap(variant.options)
    if (fromOptions && Object.keys(fromOptions).length) {
      setOptions(fromOptions)
      return
    }

    if (variant.title && product.options?.[0]?.id) {
      setOptions({ [product.options[0].id]: variant.title })
    }
  }, [product])

  // Sync URL from local state (source of truth).
  useEffect(() => {
    if (!urlApplied.current) {
      return
    }

    const params = new URLSearchParams(window.location.search)
    // The default size keeps the plain product URL; only a size the
    // customer picks goes into ?v_id=.
    const value =
      isValidVariant && selectedVariant?.id !== defaultVariantId
        ? selectedVariant?.id ?? null
        : null

    if (params.get("v_id") === value) {
      return
    }

    if (value) {
      params.set("v_id", value)
    } else {
      params.delete("v_id")
    }

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [selectedVariant?.id, isValidVariant, pathname, router, defaultVariantId])

  const inStock = useMemo(
    () => isVariantInStock(selectedVariant),
    [selectedVariant]
  )

  const actionsRef = useRef<HTMLDivElement>(null)
  const inView = useIntersection(actionsRef, "0px")
  const [quantity, setQuantity] = useState(1)

  const maxQuantity = useMemo(() => {
    const stock =
      typeof selectedVariant?.inventory_quantity === "number"
        ? selectedVariant.inventory_quantity
        : 20
    return Math.max(1, Math.min(stock > 0 ? stock : 20, 20))
  }, [selectedVariant])

  const handleAddToCart = async () => {
    if (!selectedVariant?.id) return null

    setIsAdding(true)
    setAddError(null)
    setAddSuccess(false)
    notifyCartPending(true)

    try {
      const res = await fetch("/api/cart/line-item", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          variant_id: selectedVariant.id,
          quantity: Math.min(Math.max(1, quantity), maxQuantity),
          country_code: countryCode || storeCountry(),
        }),
      })
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean
        error?: string
        cart?: HttpTypes.StoreCart
      } | null
      if (!res.ok || !data?.ok || !data.cart) {
        throw new Error(data?.error || t("product.addError"))
      }
      notifyCartUpdated(data.cart)
      setAddSuccess(true)
      trackInsight({
        type: "add_to_cart",
        product_id: product.id,
        product_handle: product.handle || undefined,
        variant_id: selectedVariant.id,
        quantity: Math.min(Math.max(1, quantity), maxQuantity),
      })
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("product.addError")
      setAddError(message)
      trackInsight({
        type: "error",
        message,
        product_id: product.id,
        product_handle: product.handle || undefined,
        variant_id: selectedVariant.id,
      })
    } finally {
      notifyCartPending(false)
      setIsAdding(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    handleAddToCart()
  }

  return (
    <>
      <div className="flex flex-col gap-y-2" ref={actionsRef}>
        <form
          method="post"
          action={`/${countryCode}/cart/add`}
          onSubmit={handleSubmit}
          className="flex flex-col gap-y-2"
          {...{
            toolname: "add_to_cart",
            tooldescription:
              t("product.addAria"),
          }}
        >
          <input type="hidden" name="product_id" value={product.id} />
          <input
            type="hidden"
            name="variant_id"
            value={isValidVariant ? selectedVariant?.id ?? "" : ""}
          />
          <input type="hidden" name="quantity" value={quantity} />
          <div>
            {(product.variants?.length ?? 0) > 1 && (
              <div className="flex flex-col gap-y-4">
                {(product.options || []).map((option) => {
                  return (
                    <div key={option.id}>
                      <OptionSelect
                        option={option}
                        current={options[option.id]}
                        updateOption={setOptionValue}
                        title={option.title ?? ""}
                        name={`options[${option.id}]`}
                        data-testid="product-options"
                        disabled={!!disabled || isAdding}
                      />
                    </div>
                  )
                })}
                <Divider />
              </div>
            )}
          </div>

          <ProductPrice product={product} variant={selectedVariant} />

          {selectedVariant && isValidVariant && (
            <p
              className="text-small-regular text-ui-fg-subtle"
              data-testid="product-availability"
            >
              {inStock ? t("product.inStock") : t("product.outOfStock")}
            </p>
          )}

          <label className="flex items-center gap-3 text-sm">
            <span className="font-medium text-grey-90">{t("product.quantity")}</span>
            <input
              type="number"
              min={1}
              max={maxQuantity}
              value={quantity}
              aria-label={t("product.quantity")}
              data-testid="product-quantity"
              disabled={!!disabled || isAdding || !inStock}
              onChange={(e) => {
                const next = Number(e.target.value)
                if (!Number.isFinite(next)) return
                setQuantity(Math.min(Math.max(1, next), maxQuantity))
              }}
              className="min-h-11 w-24 rounded-md border border-ui-border-base px-3 py-2 text-base"
            />
          </label>

          <Button
            type="submit"
            disabled={
              !inStock ||
              !selectedVariant ||
              !!disabled ||
              isAdding ||
              !isValidVariant
            }
            variant="primary"
            className="w-full h-10"
            isLoading={isAdding}
            data-testid="add-product-button"
          >
            {!selectedVariant
              ? t("product.selectVariant")
              : !inStock || !isValidVariant
              ? t("product.outOfStock")
              : isAdding
              ? t("product.adding")
              : t("product.addToCart")}
          </Button>
          {addSuccess && !addError ? (
            <p className="text-small-regular text-ui-fg-subtle" role="status">
              {t("product.added")}
            </p>
          ) : null}
          {addError ? (
            <p className="text-small-regular text-ui-fg-error" role="alert">
              {addError}
            </p>
          ) : null}
          {selectedVariant && isValidVariant && !inStock && whatsappHref() ? (
            <a
              href={
                whatsappHref(
                [
                  t("whatsapp.outOfStock"),
                  `Product: ${product.title}`,
                  `Variant: ${selectedVariant.title || Object.values(options).filter(Boolean).join(" / ")}`,
                ].join("\n")
                ) ?? undefined
              }
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex h-10 w-full items-center justify-center rounded-md border border-brand-600 text-sm font-semibold text-brand-700 hover:bg-brand-50"
              data-testid="ask-whatsapp-oos"
            >
              {t("product.askOos")}
            </a>
          ) : null}
        </form>
        <MobileActions
          product={product}
          variant={selectedVariant}
          options={options}
          updateOptions={setOptionValue}
          inStock={inStock}
          handleAddToCart={handleAddToCart}
          isAdding={isAdding}
          show={!inView}
          optionsDisabled={!!disabled || isAdding}
        />
      </div>
    </>
  )
}
