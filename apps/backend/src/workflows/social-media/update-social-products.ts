import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { SOCIAL_MEDIA_MODULE } from "../../modules/social-media"
import type SocialMediaModuleService from "../../modules/social-media/service"
import type { SocialProductWords } from "../../modules/social-media/types"

export type UpdateSocialProductsInput = {
  products: {
    product_id: string
    /** Left out: unchanged. Null: not posted. */
    posted_at?: Date | null
    /** Left out: unchanged. Null: back to the store's own words. */
    words?: SocialProductWords | null
  }[]
}

const updateSocialProductsStep = createStep(
  "update-social-products",
  async ({ products }: UpdateSocialProductsInput, { container }) => {
    const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
    const existing = await social.listSocialProducts(
      { product_id: products.map((product) => product.product_id) },
      { take: products.length }
    )
    const byProduct = new Map(existing.map((row) => [row.product_id, row]))

    const updates = products.flatMap(({ product_id, ...change }) => {
      const row = byProduct.get(product_id)
      return row ? [{ id: row.id, ...change }] : []
    })
    const additions = products
      .filter((product) => !byProduct.has(product.product_id))
      .map(({ product_id, posted_at = null, words = null }) => ({ product_id, posted_at, words }))

    if (updates.length) {
      await social.updateSocialProducts(updates)
    }
    const created = additions.length ? await social.createSocialProducts(additions) : []
    return new StepResponse(
      { count: products.length },
      {
        created: created.map((row) => row.id),
        previous: existing.map(({ id, posted_at, words }) => ({ id, posted_at, words })),
      }
    )
  },
  async (undo, { container }) => {
    if (!undo) {
      return
    }
    const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
    if (undo.created.length) {
      await social.deleteSocialProducts(undo.created)
    }
    if (undo.previous.length) {
      await social.updateSocialProducts(undo.previous)
    }
  }
)

/** Marks products as posted or not, and keeps corrected words for their images. */
export const updateSocialProductsWorkflow = createWorkflow(
  "update-social-products",
  (input: UpdateSocialProductsInput) => new WorkflowResponse(updateSocialProductsStep(input))
)
