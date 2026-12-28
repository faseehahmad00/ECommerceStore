"use client"

import { useT } from "@lib/i18n"
import { bankTransferDiscountPercent } from "@lib/util/bank-transfer"
import BankTransferDetails from "@modules/common/components/bank-transfer-details"
import { Button, Heading } from "@modules/common/components/ui"
import { useEffect, useId, useState } from "react"

export default function BankPromoBanner() {
  const t = useT()
  const percent = bankTransferDiscountPercent()
  const [open, setOpen] = useState(false)
  const titleId = useId()

  useEffect(() => {
    if (!open) {
      return
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
      }
    }
    window.addEventListener("keydown", onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  return (
    <>
      <div className="border-b border-brand-200 bg-brand-700 text-white">
        <div className="content-container flex min-h-9 items-center justify-center py-1.5 text-center text-xs sm:text-sm">
          <p>
            {t("bankPromo.bar", { percent })}{" "}
            <button
              type="button"
              className="tap-target font-semibold underline underline-offset-2 hover:text-brand-50"
              onClick={() => setOpen(true)}
              data-testid="bank-promo-banner-details"
            >
              {t("bankPromo.details")}
            </button>
          </p>
        </div>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-testid="bank-promo-banner-modal"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <Heading
              id={titleId}
              level="h2"
              className="text-xl font-semibold text-grey-90"
            >
              {t("bankPromo.title", { percent })}
            </Heading>
            <BankTransferDetails className="mt-3" />
            <Button
              type="button"
              size="large"
              className="mt-5 w-full"
              onClick={() => setOpen(false)}
              data-testid="bank-promo-banner-close"
            >
              {t("bankPromo.close")}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  )
}
