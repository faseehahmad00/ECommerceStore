import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createPromotionsWorkflow, updatePromotionsWorkflow } from "@medusajs/medusa/core-flows"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { BANK_TRANSFER_PROMO_CODE } from "../../lib/bank-transfer"
import { forgetStoreProfile, storeCurrency } from "../../lib/store-profile"
import { revalidateStorefront } from "../../lib/storefront-revalidate"
import { STOREFRONT_SETTINGS_MODULE } from "../../modules/storefront-settings"
import type { StorefrontSettings } from "../../modules/storefront-settings/config"
import type StorefrontSettingsModuleService from "../../modules/storefront-settings/service"

export type SaveStorefrontSettingsInput = { settings: StorefrontSettings }

type Previous = { id: string; data: Record<string, unknown> | null }

const saveSettingsStep = createStep(
  "save-storefront-settings",
  async ({ settings }: SaveStorefrontSettingsInput, { container }) => {
    const service: StorefrontSettingsModuleService = container.resolve(STOREFRONT_SETTINGS_MODULE)
    const [existing] = await service.listStorefrontSettings(
      {},
      { take: 1, order: { created_at: "ASC" } }
    )
    const data = settings as unknown as Record<string, unknown>
    const saved = existing
      ? await service.updateStorefrontSettings({ id: existing.id, data })
      : await service.createStorefrontSettings({ data })
    forgetStoreProfile()
    const previous: Previous = {
      id: saved.id,
      data: existing ? (existing.data as Record<string, unknown>) : null,
    }
    return new StepResponse(settings, previous)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const service: StorefrontSettingsModuleService = container.resolve(STOREFRONT_SETTINGS_MODULE)
    if (previous.data) {
      await service.updateStorefrontSettings({ id: previous.id, data: previous.data })
    } else {
      await service.deleteStorefrontSettings(previous.id)
    }
    forgetStoreProfile()
  }
)

/** Keeps the bank transfer promotion at the percentage in the settings. */
const syncBankTransferPromotionStep = createStep(
  "sync-bank-transfer-promotion",
  async ({ settings }: SaveStorefrontSettingsInput, { container }) => {
    const { bank_transfer, bank_discount_percent } = settings.checkout
    const percent = bank_transfer ? bank_discount_percent : 0
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const {
      data: [promotion],
    } = await query.graph({
      entity: "promotion",
      fields: ["id", "status", "application_method.value"],
      filters: { code: BANK_TRANSFER_PROMO_CODE },
    })
    // Without a discount the code is never added to a cart, so it can stay.
    if (!percent || Number(promotion?.application_method?.value) === percent) {
      return new StepResponse(undefined)
    }
    if (promotion) {
      await updatePromotionsWorkflow(container).run({
        input: {
          promotionsData: [{ id: promotion.id, application_method: { value: percent } }],
        },
      })
      return new StepResponse(undefined)
    }
    await createPromotionsWorkflow(container).run({
      input: {
        promotionsData: [
          {
            code: BANK_TRANSFER_PROMO_CODE,
            type: "standard",
            status: "active",
            is_automatic: false,
            application_method: {
              type: "percentage",
              target_type: "items",
              allocation: "across",
              value: percent,
              currency_code: storeCurrency(),
            },
          },
        ],
      },
    })
    return new StepResponse(undefined)
  }
)

/** Every page shows the name, logo or footer, so all cached pages are dropped. */
const refreshStorefrontStep = createStep(
  "refresh-storefront-after-settings",
  async (_: void, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    await revalidateStorefront(logger, "store front assets saved", { tags: ["store-config"] })
    return new StepResponse(undefined)
  }
)

export const saveStorefrontSettingsWorkflow = createWorkflow(
  "save-storefront-settings",
  (input: SaveStorefrontSettingsInput) => {
    const settings = saveSettingsStep(input)
    syncBankTransferPromotionStep(input)
    refreshStorefrontStep()
    return new WorkflowResponse(settings)
  }
)
