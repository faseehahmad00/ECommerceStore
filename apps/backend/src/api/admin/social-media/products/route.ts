import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, QueryContext } from "@medusajs/framework/utils"
import { storeCurrency } from "../../../../lib/store-profile"
import { SOCIAL_MEDIA_MODULE } from "../../../../modules/social-media"
import type SocialMediaModuleService from "../../../../modules/social-media/service"
import type { SocialProductWords } from "../../../../modules/social-media/types"

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null)

/**
 * Products with what a post needs: Urdu name, sizes with today's prices, photo
 * and whether they have been posted. Filters: `posted=yes|no`, `q`,
 * `category_id`, `collection_id`, `id`.
 */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 200)
  const offset = Math.max(Number(req.query.offset) || 0, 0)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const social: SocialMediaModuleService = req.scope.resolve(SOCIAL_MEDIA_MODULE)

  const wanted = [req.query.id].flat().filter((id): id is string => typeof id === "string")
  const posted = async () =>
    (
      await social.listSocialProducts(
        { posted_at: { $ne: null } },
        { select: ["product_id"], take: 100_000 }
      )
    ).map((row) => row.product_id)

  const filters: Record<string, unknown> = {}
  if (wanted.length) {
    filters.id = wanted
  } else {
    filters.status = "published"
    if (req.query.posted === "yes") {
      filters.id = await posted()
    } else if (req.query.posted === "no") {
      filters.id = { $nin: await posted() }
    }
  }
  const q = text(req.query.q)
  if (q) {
    filters.q = q
  }
  const category = text(req.query.category_id)
  if (category) {
    filters.categories = { id: category }
  }
  const collection = text(req.query.collection_id)
  if (collection) {
    filters.collection_id = collection
  }

  const { data, metadata } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "status",
      "thumbnail",
      "metadata",
      "images.url",
      "variants.id",
      "variants.title",
      "variants.variant_rank",
      "variants.calculated_price.calculated_amount",
    ],
    filters,
    pagination: { take: limit, skip: offset, order: { title: "ASC" } },
    context: {
      variants: { calculated_price: QueryContext({ currency_code: storeCurrency() }) },
    },
  })

  const rows = await social.listSocialProducts(
    { product_id: data.map((product) => product.id) },
    { take: limit }
  )
  const known = new Map(rows.map((row) => [row.product_id, row]))

  res.json({
    products: data.map((product) => {
      const meta = product.metadata ?? {}
      const reviewed = [true, "true", 1, "1"].includes(
        meta.translation_ur_reviewed as string | number | boolean
      )
      return {
        id: product.id,
        title: product.title,
        // Urdu text a person has not checked never goes on a post by itself.
        title_ur: reviewed ? text(meta.title_ur) : null,
        handle: product.handle,
        brand: text(meta.brand),
        thumbnail: product.thumbnail,
        photo: product.thumbnail ?? product.images?.[0]?.url ?? null,
        posted_at: known.get(product.id)?.posted_at ?? null,
        words: (known.get(product.id)?.words ?? null) as SocialProductWords | null,
        sizes: [...(product.variants ?? [])]
          .sort((a, b) => (a?.variant_rank ?? 0) - (b?.variant_rank ?? 0))
          .map((variant) => ({
            id: variant.id,
            title: variant.title,
            price:
              (variant as { calculated_price?: { calculated_amount?: number | null } | null })
                .calculated_price?.calculated_amount ?? null,
          })),
      }
    }),
    count: metadata?.count ?? data.length,
    limit,
    offset,
  })
}
