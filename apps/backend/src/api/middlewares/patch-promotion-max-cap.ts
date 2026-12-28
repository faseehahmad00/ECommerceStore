import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import {
  clampPromotionActions,
  parseMaxDiscountAmount,
} from "../../lib/promotion-max-cap"

type PromotionServiceLike = {
  computeActions: (...args: unknown[]) => Promise<unknown>
  listPromotions?: (
    filters?: Record<string, unknown>,
    config?: Record<string, unknown>
  ) => Promise<
    Array<{
      code?: string | null
      metadata?: Record<string, unknown> | null
      application_method?: { type?: string | null } | null
    }>
  >
  __maxCapPatched?: boolean
}

let patchPromise: Promise<void> | null = null

async function patchPromotionService(promo: PromotionServiceLike) {
  if (promo.__maxCapPatched) {
    return
  }

  const original = promo.computeActions.bind(promo)

  promo.computeActions = async (...args: unknown[]) => {
    const actions = (await original(...args)) as Array<{
      action: string
      code?: string
      amount?: number | string
      [key: string]: unknown
    }>

    if (!Array.isArray(actions) || !actions.length) {
      return actions
    }

    const codes = Array.from(
      new Set(
        actions
          .map((action) => action.code?.trim())
          .filter((code): code is string => Boolean(code))
      )
    )

    if (!codes.length || typeof promo.listPromotions !== "function") {
      return actions
    }

    const promotions = await promo.listPromotions(
      { code: codes },
      {
        take: codes.length,
        relations: ["application_method"],
      }
    )

    return clampPromotionActions(
      actions,
      promotions.map((promotion) => ({
        code: promotion.code || "",
        isPercentage: promotion.application_method?.type === "percentage",
        maxDiscountAmount: parseMaxDiscountAmount(promotion.metadata),
      }))
    )
  }

  promo.__maxCapPatched = true
}

/**
 * Patch PromotionModule.computeActions once so percentage max caps apply
 * everywhere Medusa refreshes cart promotion adjustments.
 */
export async function patchPromotionMaxCap(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    if (!patchPromise) {
      patchPromise = (async () => {
        const promo = req.scope.resolve(
          Modules.PROMOTION
        ) as PromotionServiceLike
        await patchPromotionService(promo)
      })().catch((error) => {
        patchPromise = null
        throw error
      })
    }
    await patchPromise
  } catch {
    // Don't block the request if patching fails; promotions still work uncapped.
  }
  next()
}
