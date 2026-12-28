import {
  createPromotionsWorkflow,
  updatePromotionsWorkflow,
} from "@medusajs/medusa/core-flows"
import { Modules } from "@medusajs/framework/utils"
import {
  mergeMaxDiscountIntoMetadata,
  normalizeMaxDiscountAmountInput,
} from "../../lib/promotion-max-cap"

function readMaxCap(additionalData: Record<string, unknown> | undefined) {
  if (!additionalData || !("max_discount_amount" in additionalData)) {
    return undefined
  }
  return normalizeMaxDiscountAmountInput(additionalData.max_discount_amount)
}

createPromotionsWorkflow.hooks.promotionsCreated(
  async ({ promotions, additional_data }, { container }) => {
    const maxCap = readMaxCap(
      additional_data as Record<string, unknown> | undefined
    )
    if (maxCap === undefined || !promotions?.length) {
      return
    }

    const promotionModule = container.resolve(Modules.PROMOTION) as {
      updatePromotions: (
        data: Array<{ id: string; metadata: Record<string, unknown> }>
      ) => Promise<unknown>
      retrievePromotion: (
        id: string,
        config?: { select?: string[] }
      ) => Promise<{ id: string; metadata?: Record<string, unknown> | null }>
    }

    for (const promotion of promotions) {
      const current = await promotionModule.retrievePromotion(promotion.id, {
        select: ["id", "metadata"],
      })
      await promotionModule.updatePromotions([
        {
          id: promotion.id,
          metadata: mergeMaxDiscountIntoMetadata(current.metadata, maxCap),
        },
      ])
    }
  }
)

updatePromotionsWorkflow.hooks.promotionsUpdated(
  async ({ promotions, additional_data }, { container }) => {
    const maxCap = readMaxCap(
      additional_data as Record<string, unknown> | undefined
    )
    if (maxCap === undefined || !promotions?.length) {
      return
    }

    const promotionModule = container.resolve(Modules.PROMOTION) as {
      updatePromotions: (
        data: Array<{ id: string; metadata: Record<string, unknown> }>
      ) => Promise<unknown>
      retrievePromotion: (
        id: string,
        config?: { select?: string[] }
      ) => Promise<{ id: string; metadata?: Record<string, unknown> | null }>
    }

    for (const promotion of promotions) {
      const current = await promotionModule.retrievePromotion(promotion.id, {
        select: ["id", "metadata"],
      })
      await promotionModule.updatePromotions([
        {
          id: promotion.id,
          metadata: mergeMaxDiscountIntoMetadata(current.metadata, maxCap),
        },
      ])
    }
  }
)
