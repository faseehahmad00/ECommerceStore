"use client"

import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
} from "@headlessui/react"
import { retrieveCart } from "@lib/data/cart"
import { CART_PENDING_EVENT, CART_UPDATED_EVENT } from "@lib/util/cart-events"
import { convertToLocale } from "@lib/util/money"
import { XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@modules/common/components/ui"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemPrice from "@modules/common/components/line-item-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"
import { usePathname } from "@lib/router/navigation"
import { useLocale, useT } from "@lib/i18n"
import { urduTitle } from "@lib/util/translation-status"
import { Fragment, useEffect, useRef, useState } from "react"

const countItems = (cart?: HttpTypes.StoreCart | null) =>
  cart?.items?.reduce((acc, item) => acc + item.quantity, 0) || 0

const CartDropdown = ({
  cart: serverCart,
}: {
  cart?: HttpTypes.StoreCart | null
}) => {
  const [clientCart, setClientCart] = useState<HttpTypes.StoreCart | null>(null)
  const cartState = clientCart ?? serverCart
  const [activeTimer, setActiveTimer] = useState<ReturnType<typeof setTimeout> | undefined>(
    undefined
  )
  const [cartOpen, setCartOpen] = useState(false)
  const t = useT()
  const locale = useLocale()
  const [cartPending, setCartPending] = useState(false)

  const open = () => setCartOpen(true)
  const close = () => setCartOpen(false)

  const totalItems = countItems(cartState)
  const subtotal = cartState?.subtotal ?? 0
  const itemRef = useRef<number>(totalItems || 0)

  useEffect(() => {
    const apply = (cart: HttpTypes.StoreCart | null | undefined) => {
      if (cart) {
        setClientCart(cart)
      }
    }
    const loadInitial = () =>
      retrieveCart()
        .then((cart) => {
          itemRef.current = countItems(cart)
          apply(cart)
        })
        .catch(() => {})

    const onUpdated = (event: Event) => {
      const cart = (event as CustomEvent<{ cart?: HttpTypes.StoreCart | null }>)
        .detail?.cart
      if (cart?.id) {
        apply(cart)
        return
      }
      retrieveCart()
        .then(apply)
        .catch(() => {})
    }

    window.addEventListener(CART_UPDATED_EVENT, onUpdated)
    if (!serverCart) {
      loadInitial()
    }
    return () => window.removeEventListener(CART_UPDATED_EVENT, onUpdated)
  }, [serverCart])

  useEffect(() => {
    const onPending = (event: Event) => {
      const detail = (event as CustomEvent<{ pending?: boolean }>).detail
      setCartPending(Boolean(detail?.pending))
    }
    window.addEventListener(CART_PENDING_EVENT, onPending)
    return () => window.removeEventListener(CART_PENDING_EVENT, onPending)
  }, [])

  const timedOpen = () => {
    open()
    const timer = setTimeout(close, 5000)
    setActiveTimer(timer)
  }

  useEffect(() => {
    return () => {
      if (activeTimer) {
        clearTimeout(activeTimer)
      }
    }
  }, [activeTimer])

  const pathname = usePathname()

  useEffect(() => {
    const onCartOrCheckout =
      pathname.includes("/cart") || pathname.includes("/checkout")
    if (itemRef.current !== totalItems && !onCartOrCheckout) {
      timedOpen()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalItems, itemRef.current])

  return (
    <>
      <button
        type="button"
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-sm font-medium text-grey-80 hover:text-brand-600"
        onClick={open}
        data-testid="nav-cart-link"
        aria-label={t("shell.cartCount", { count: totalItems })}
      >
        <span className="hidden sm:inline">
          {t("shell.cartCount", { count: totalItems })}
          {cartPending ? "…" : ""}
        </span>
        <span className="inline-flex items-center gap-1 sm:hidden" aria-hidden>
          {t("shell.cart")}
          {totalItems > 0 ? (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold leading-none text-white">
              {totalItems > 99 ? "99+" : totalItems}
            </span>
          ) : null}
        </span>
        {cartPending ? (
          <span
            className="absolute right-0 top-1 h-3 w-3 animate-spin rounded-full border-2 border-brand-600 border-t-transparent sm:hidden"
            aria-hidden
          />
        ) : null}
      </button>

      <Transition show={cartOpen} as={Fragment}>
        <Dialog onClose={close} className="relative z-[70]">
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
          </Transition.Child>

          <div className="fixed inset-0 flex justify-end">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="translate-x-full"
              enterTo="translate-x-0"
              leave="ease-in duration-150"
              leaveFrom="translate-x-0"
              leaveTo="translate-x-full"
            >
              <DialogPanel
                className="flex h-full w-full max-w-md flex-col bg-white shadow-xl"
                data-testid="nav-cart-dropdown"
              >
                <div className="flex items-center justify-between border-b border-grey-20 px-4 py-3">
                  <DialogTitle className="text-base font-semibold text-grey-90">
                    {t("cart.title")}
                  </DialogTitle>
                  <button
                    type="button"
                    onClick={close}
                    aria-label={t("drawer.close")}
                    className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-grey-10"
                  >
                    <XMark />
                  </button>
                </div>

                {cartState && cartState.items?.length ? (
                  <>
                    <div className="flex-1 overflow-y-auto px-4 py-4">
                      <div className="grid grid-cols-1 gap-y-6">
                        {cartState.items
                          .sort((a, b) =>
                            (a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1
                          )
                          .map((item) => (
                            <div
                              className="grid grid-cols-[88px_1fr] gap-x-3"
                              key={item.id}
                              data-testid="cart-item"
                            >
                              <LocalizedClientLink
                                href={`/products/${item.product_handle}`}
                                onClick={close}
                              >
                                <Thumbnail
                                  thumbnail={item.thumbnail}
                                  images={item.variant?.product?.images}
                                  size="square"
                                />
                              </LocalizedClientLink>
                              <div className="flex flex-col justify-between">
                                <div>
                                  <h3 className="text-sm font-medium text-grey-90">
                                    <LocalizedClientLink
                                      href={`/products/${item.product_handle}`}
                                      onClick={close}
                                      data-testid="product-link"
                                    >
                                      {(locale === "ur" && urduTitle(item.product)) || item.title}
                                    </LocalizedClientLink>
                                  </h3>
                                  <LineItemOptions
                                    variant={item.variant}
                                    data-testid="cart-item-variant"
                                    data-value={item.variant}
                                  />
                                  <span
                                    className="text-sm text-grey-50"
                                    data-testid="cart-item-quantity"
                                    data-value={item.quantity}
                                  >
                                    {t("drawer.qty", { count: item.quantity })}
                                  </span>
                                </div>
                                <div className="mt-2 flex items-center justify-between">
                                  <DeleteButton
                                    id={item.id}
                                    productHandle={item.product_handle}
                                    productId={item.product_id}
                                    variantId={item.variant_id}
                                    quantity={item.quantity}
                                    data-testid="cart-item-remove-button"
                                  >
                                    {t("cart.remove")}
                                  </DeleteButton>
                                  <LineItemPrice
                                    item={item}
                                    style="tight"
                                    currencyCode={cartState.currency_code}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                    <div className="space-y-3 border-t border-grey-20 p-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-grey-90">
                          {t("cart.subtotal")}
                        </span>
                        <span
                          className="font-semibold"
                          data-testid="cart-subtotal"
                          data-value={subtotal}
                        >
                          {convertToLocale({
                            amount: subtotal,
                            currency_code: cartState.currency_code,
                          })}
                        </span>
                      </div>
                      <LocalizedClientLink href="/cart" onClick={close}>
                        <Button
                          className="w-full"
                          size="large"
                          data-testid="go-to-cart-button"
                        >
                          {t("drawer.goToCart")}
                        </Button>
                      </LocalizedClientLink>
                      <LocalizedClientLink href="/checkout" onClick={close}>
                        <Button
                          className="w-full"
                          size="large"
                          variant="secondary"
                        >
                          {t("drawer.checkout")}
                        </Button>
                      </LocalizedClientLink>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                    <p className="text-sm text-grey-60">
                      {t("drawer.empty")}
                    </p>
                    <LocalizedClientLink href="/store" onClick={close}>
                      <Button>{t("cart.empty.cta")}</Button>
                    </LocalizedClientLink>
                  </div>
                )}
              </DialogPanel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition>
    </>
  )
}

export default CartDropdown
