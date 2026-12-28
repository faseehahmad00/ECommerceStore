"use client"

import { useT } from "@lib/i18n"
import { usePathname } from "@lib/router/navigation"
import { XMark } from "@medusajs/icons"
import type { StoreCart } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"
import { useEffect, useState } from "react"

/** Floating reminder for visitors who left items in their cart. */
export default function PendingCartNudge({ cart }: { cart: StoreCart }) {
  const t = useT()
  const pathname = usePathname()
  const count = (cart.items ?? []).reduce((sum, item) => sum + (item.quantity || 0), 0)
  // Closing hides the reminder for this visit until the cart changes,
  // instead of bringing it back on every page.
  const dismissKey = `store-cart-nudge-closed:${cart.id}:${count}`
  const [isClosed, setIsClosed] = useState(true)
  useEffect(() => {
    let closed = false
    try {
      closed = sessionStorage.getItem(dismissKey) === "1"
    } catch {}
    setIsClosed(closed)
  }, [dismissKey])
  const close = () => {
    setIsClosed(true)
    try {
      sessionStorage.setItem(dismissKey, "1")
    } catch {}
  }

  if (count < 1 || pathname?.includes("/cart")) {
    return null
  }

  return (
    <div
      className={clx(
        // Phones: bottom-left, clear of the WhatsApp button on the right, and
        // hidden while the product page's sticky Add to cart bar shows.
        // Desktop: bottom-right, to the left of the WhatsApp button.
        "fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-3 right-[4.5rem] z-30 transition-opacity duration-300 ease-in-out rtl:left-[4.5rem] rtl:right-3 small:bottom-6 small:left-auto small:right-24 small:w-[22rem] small:rtl:left-24 small:rtl:right-auto [html[data-sticky-cta]_&]:hidden lg:[html[data-sticky-cta]_&]:block [html[data-urdu-prompt]_&]:hidden",
        {
          "pointer-events-none invisible opacity-0": isClosed,
          "visible opacity-100": !isClosed,
        }
      )}
      data-testid="pending-cart-banner"
    >
      <div className="relative w-full rounded-lg bg-black p-4 pe-12 text-white shadow-lg sm:p-5 sm:pe-12">
        <button
          type="button"
          className="absolute end-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-full text-neutral-300 hover:bg-white/10 hover:text-white"
          onClick={close}
          aria-label={t("common.dismiss")}
        >
          <XMark />
        </button>
        <p className="text-[15px] font-medium text-white">
          {count === 1 ? t("nudge.pendingOne") : t("nudge.pendingMany", { count })}
        </p>
        <div className="mt-3">
          <LocalizedClientLink
            className="inline-flex min-h-11 items-center rounded-2xl border border-white bg-white px-4 py-2.5 text-[15px] text-neutral-950 shadow-none outline-none"
            href="/cart"
          >
            {t("cart.viewCart")}
          </LocalizedClientLink>
        </div>
      </div>
    </div>
  )
}
