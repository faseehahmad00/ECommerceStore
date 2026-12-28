"use client"

import { Badge, Input, Label, Text } from "@modules/common/components/ui"
import React from "react"
import { useRouter } from "@lib/router/navigation"
import { useT, type Translator } from "@lib/i18n"

import {
  bankTransferDiscountPercent,
  isBankTransferPromoCode,
} from "@lib/util/bank-transfer"
import { convertToLocale } from "@lib/util/money"
import { trackInsight } from "@lib/insights/track"
import { getPromotionMaxDiscountAmount } from "@lib/util/promotion-label"
import { HttpTypes } from "@medusajs/types"
import Trash from "@modules/common/icons/trash"
import ErrorMessage from "../error-message"
import { SubmitButton } from "../submit-button"

function promotionBadgeLabel(
  promotion: HttpTypes.StoreCartPromotion,
  t: Translator,
  currency_code: string
): string {
  const code = promotion.code?.trim().toUpperCase() || t("promo.generic")
  const method = promotion.application_method
  const percent = Number(method?.value)
  const isPercentage = method?.type === "percentage" && Number.isFinite(percent)
  const cap = getPromotionMaxDiscountAmount(promotion)
  const max = cap == null ? null : convertToLocale({ amount: cap, currency_code })
  if (isPercentage && max != null) {
    return t("promo.offMax", { code, percent, max })
  }
  if (isPercentage) {
    return t("promo.off", { code, percent })
  }
  if (max != null) {
    return t("promo.max", { code, max })
  }
  return code
}

type DiscountCodeProps = {
  cart: HttpTypes.StoreCart
}

const DiscountCode: React.FC<DiscountCodeProps> = ({ cart }) => {
  const [isOpen, setIsOpen] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const [codeInput, setCodeInput] = React.useState("")
  const router = useRouter()
  const t = useT()

  const { promotions = [] } = cart

  const removePromotionCode = async (code: string) => {
    setErrorMessage("")
    setPending(true)
    try {
      const remaining = promotions
        .filter((promotion) => promotion.code !== code)
        .map((p) => p.code!)
        .filter(Boolean)
        .map((c) => c.trim().toUpperCase())
        .filter((c) => !isBankTransferPromoCode(c))
      const res = await fetch("/api/cart/promotions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ codes: remaining }),
      })
      if (!res.ok) {
        let detail = t("promo.removeError")
        try {
          const data = await res.json()
          if (data?.error) {
            detail = data.error
          }
        } catch {
          // keep default
        }
        setErrorMessage(detail)
        trackInsight({
          type: "error",
          message: detail,
          metadata: { code },
        })
        return
      }
      const data = await res.json()
      if (!data.ok) {
        const detail = data.error || t("promo.removeError")
        setErrorMessage(detail)
        trackInsight({
          type: "error",
          message: detail,
          metadata: { code },
        })
        return
      }
      router.refresh()
    } catch (e: unknown) {
      setErrorMessage(
        e instanceof Error ? e.message : t("promo.removeError")
      )
    } finally {
      setPending(false)
    }
  }

  const addPromotionCode = async (formData: FormData) => {
    setErrorMessage("")
    const raw = formData.get("code")
    if (!raw) {
      return
    }
    const code = String(raw).trim().toUpperCase()
    if (!code) {
      return
    }
    if (isBankTransferPromoCode(code)) {
      setErrorMessage(t("promo.bankOnly"))
      return
    }

    const codes = promotions
      .filter((p) => p.code !== undefined && !isBankTransferPromoCode(p.code))
      .map((p) => p.code!.trim().toUpperCase())
    if (!codes.includes(code)) {
      codes.push(code)
    }

    setPending(true)
    try {
      const res = await fetch("/api/cart/promotions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ codes }),
      })
      let data: { ok?: boolean; error?: string } = {}
      try {
        data = await res.json()
      } catch {
        data = {}
      }
      if (!res.ok || !data.ok) {
        const detail =
          !data.error ||
          data.error.startsWith("This code can’t be used on this order")
            ? t("promo.rejected")
            : data.error
        setErrorMessage(detail)
        trackInsight({
          type: "promo_rejected",
          message: detail,
          metadata: { code },
        })
        return
      }
      trackInsight({
        type: "promo_applied",
        metadata: { code },
      })
      setCodeInput("")
      router.refresh()
    } catch (e: unknown) {
      const detail =
        e instanceof Error ? e.message : t("promo.cannotApply")
      setErrorMessage(detail)
      trackInsight({
        type: "promo_rejected",
        message: detail,
        metadata: { code },
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="w-full bg-white flex flex-col">
      <div className="txt-medium">
        <form action={(a) => addPromotionCode(a)} className="w-full mb-5">
          <Label className="flex gap-x-1 my-2 items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              type="button"
              className="txt-medium text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              data-testid="add-discount-button"
            >
              {t("promo.add")}
            </button>
          </Label>

          {isOpen && (
            <>
              <div className="flex w-full gap-x-2">
                <Input
                  className="size-full uppercase tracking-wide"
                  id="promotion-input"
                  name="code"
                  type="text"
                  aria-label={t("promo.placeholder")}
                  placeholder={t("promo.placeholder")}
                  autoFocus={false}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={pending}
                  value={codeInput}
                  onChange={(event) =>
                    setCodeInput(event.target.value.toUpperCase())
                  }
                  data-testid="discount-input"
                />
                <SubmitButton
                  variant="secondary"
                  data-testid="discount-apply-button"
                  disabled={pending}
                >
                  {pending ? t("promo.applying") : t("promo.apply")}
                </SubmitButton>
              </div>

              <ErrorMessage
                error={errorMessage}
                data-testid="discount-error-message"
              />
            </>
          )}
        </form>

        {promotions.length > 0 && (
          <div className="w-full flex items-center">
            <div className="flex flex-col w-full">
              <p className="mb-2 text-sm font-medium text-grey-90">
                {t("promo.applied")}
              </p>

              {promotions.map((promotion) => {
                const isBankPromo =
                  isBankTransferPromoCode(promotion.code)
                return (
                  <div
                    key={promotion.id}
                    className="flex items-center justify-between w-full max-w-full mb-2"
                    data-testid="discount-row"
                  >
                    <Text className="flex gap-x-1 items-baseline txt-small-plus w-4/5 pe-1">
                      <span className="truncate" data-testid="discount-code">
                        <Badge
                          color={
                            promotion.is_automatic || isBankPromo
                              ? "green"
                              : "grey"
                          }
                        >
                          {isBankPromo
                            ? t("promo.bankBadge", {
                                percent: bankTransferDiscountPercent(),
                              })
                            : promotionBadgeLabel(promotion, t, cart.currency_code)}
                        </Badge>
                      </span>
                    </Text>
                    {!promotion.is_automatic && !isBankPromo && (
                      <button
                        className="flex items-center"
                        onClick={() => {
                          if (!promotion.code) {
                            return
                          }
                          removePromotionCode(promotion.code)
                        }}
                        disabled={pending}
                        data-testid="remove-discount-button"
                      >
                        <Trash size={15} />
                        <span className="sr-only">
                          {t("promo.remove")}
                        </span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default DiscountCode
