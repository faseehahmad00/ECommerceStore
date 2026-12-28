import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  batchLinkProductsToCollectionWorkflow,
  createCollectionsWorkflow,
  createPromotionsWorkflow,
} from "@medusajs/medusa/core-flows"
import { storeCurrency } from "../lib/store-profile"

/**
 * Sync brand product collections from `product.metadata.brand` and
 * optionally create automatic percentage promotions that target each
 * collection via `items.product.collection_id`.
 *
 * Run:
 *   yarn medusa exec ./src/scripts/sync-brand-collections.ts
 *
 * Set discount % per brand below (0 = sync collection only, skip promo).
 * Re-running is idempotent: existing collections/promotions are updated in
 * membership only; promo codes that already exist are left alone.
 *
 */

/** Edit these rates before creating/activating brand discounts. */
const BRAND_DISCOUNT_PERCENT: Record<string, number> = {
  // "Example Brand": 10,
}

function slugifyBrand(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48)
}

function promoCodeFor(brand: string): string {
  return `BRAND-${slugifyBrand(brand).toUpperCase()}`
}

function collectionHandleFor(brand: string): string {
  return `brand-${slugifyBrand(brand)}`
}

export default async function syncBrandCollections({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "title", "status", "metadata", "collection_id"],
    filters: {
      status: ProductStatus.PUBLISHED,
    },
  })

  const byBrand = new Map<string, string[]>()
  for (const product of products) {
    const brand =
      typeof product.metadata?.brand === "string"
        ? product.metadata.brand.trim()
        : ""
    if (!brand) {
      continue
    }
    const list = byBrand.get(brand) || []
    list.push(product.id)
    byBrand.set(brand, list)
  }

  const brands = [...byBrand.keys()].sort((a, b) => a.localeCompare(b))
  logger.info(
    `Found ${brands.length} brands across ${products.length} published products.`
  )

  if (!brands.length) {
    logger.info("Nothing to sync.")
    return
  }

  const { data: existingCollections } = await query.graph({
    entity: "product_collection",
    fields: ["id", "title", "handle", "products.id"],
  })

  const collectionByHandle = new Map(
    existingCollections.map((c) => [c.handle, c])
  )
  const collectionByTitle = new Map(
    existingCollections.map((c) => [c.title.toLowerCase(), c])
  )

  const missing = brands.filter((brand) => {
    const handle = collectionHandleFor(brand)
    return (
      !collectionByHandle.has(handle) &&
      !collectionByTitle.has(brand.toLowerCase())
    )
  })

  if (missing.length) {
    await createCollectionsWorkflow(container).run({
      input: {
        collections: missing.map((brand) => ({
          title: brand,
          handle: collectionHandleFor(brand),
          metadata: { brand },
        })),
      },
    })
    logger.info(`Created ${missing.length} brand collection(s).`)
  }

  const { data: allCollections } = await query.graph({
    entity: "product_collection",
    fields: ["id", "title", "handle", "products.id"],
  })

  const resolveCollection = (brand: string) => {
    const handle = collectionHandleFor(brand)
    return (
      allCollections.find((c) => c.handle === handle) ||
      allCollections.find(
        (c) => c.title.toLowerCase() === brand.toLowerCase()
      )
    )
  }

  for (const brand of brands) {
    const collection = resolveCollection(brand)
    if (!collection) {
      logger.warn(`No collection for ${brand}; skipping.`)
      continue
    }

    const desired = new Set(byBrand.get(brand) || [])
    const current = new Set(
      (collection.products || []).map((p: { id: string }) => p.id)
    )
    const add = [...desired].filter((id) => !current.has(id))
    const remove = [...current].filter((id) => !desired.has(id))

    if (add.length || remove.length) {
      await batchLinkProductsToCollectionWorkflow(container).run({
        input: {
          id: collection.id,
          add,
          remove,
        },
      })
      logger.info(
        `${brand}: +${add.length} / -${remove.length} (now ${desired.size})`
      )
    } else {
      logger.info(`${brand}: already synced (${desired.size} products)`)
    }
  }

  const { data: existingPromos } = await query.graph({
    entity: "promotion",
    fields: ["id", "code", "status", "is_automatic"],
  })
  const promoByCode = new Map(
    existingPromos.map((p) => [String(p.code).toUpperCase(), p])
  )

  const toCreate: {
    brand: string
    collectionId: string
    percent: number
  }[] = []

  for (const brand of brands) {
    const percent = BRAND_DISCOUNT_PERCENT[brand]
    if (percent == null || percent <= 0) {
      continue
    }
    const collection = resolveCollection(brand)
    if (!collection) {
      continue
    }
    const code = promoCodeFor(brand)
    if (promoByCode.has(code)) {
      logger.info(`Promotion ${code} already exists; leave Admin to edit.`)
      continue
    }
    toCreate.push({ brand, collectionId: collection.id, percent })
  }

  if (toCreate.length) {
    await createPromotionsWorkflow(container).run({
      input: {
        promotionsData: toCreate.map(({ brand, collectionId, percent }) => ({
          code: promoCodeFor(brand),
          type: "standard" as const,
          status: "active" as const,
          is_automatic: true,
          application_method: {
            type: "percentage" as const,
            target_type: "items" as const,
            allocation: "each" as const,
            value: percent,
            currency_code: storeCurrency(),
            target_rules: [
              {
                attribute: "items.product.collection_id",
                operator: "eq" as const,
                values: [collectionId],
              },
            ],
          },
          metadata: {
            brand,
            source: "sync-brand-collections",
          },
        })),
      },
    })
    logger.info(
      `Created ${toCreate.length} automatic brand promotion(s): ${toCreate
        .map((t) => `${t.brand} ${t.percent}%`)
        .join(", ")}`
    )
  } else {
    logger.info(
      "No new promotions created. Set BRAND_DISCOUNT_PERCENT in this script or create them in Admin → Promotions."
    )
  }
}
