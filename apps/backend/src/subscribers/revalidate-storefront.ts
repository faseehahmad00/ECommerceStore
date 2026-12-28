import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework/subscribers"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { revalidateStorefront } from "../lib/storefront-revalidate"

const PRODUCT_EVENTS = [
  "product.created",
  "product.updated",
  "product-variant.created",
  "product-variant.updated",
  "product-variant.deleted",
  "inventory-level.updated",
] as const

export default async function revalidateStorefrontHandler({
  event,
  container,
}: SubscriberArgs<Record<string, unknown>>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  // Product events carry the product id; variant and inventory events don't
  // name the product, so only the shared tags are refreshed for those.
  const id = event.data?.id
  const productIds =
    event.name.startsWith("product.") && typeof id === "string" ? [id] : []
  await revalidateStorefront(logger, event.name, {
    tags: ["products", "featured", "brands", "categories", "collections"],
    paths: ["/sitemap.xml"],
    product_ids: productIds,
  })
}

export const config: SubscriberConfig = {
  event: [...PRODUCT_EVENTS],
}
