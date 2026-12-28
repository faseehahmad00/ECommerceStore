import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"

const STRIP_METADATA_KEYS = new Set([
  "image_sources",
  "description_enriched_at",
  "description_has_online_source",
  "source",
])

function stripProduct(product: Record<string, unknown>, fields: string) {
  const meta = product.metadata
  if (meta && typeof meta === "object" && !Array.isArray(meta)) {
    const next: Record<string, unknown> = { ...(meta as object) }
    for (const key of STRIP_METADATA_KEYS) {
      delete next[key]
    }
    product.metadata = next
  }

  const asksInventory =
    fields.includes("inventory_items") ||
    fields.includes("*variants.inventory_items") ||
    fields.includes("variants.inventory_items")

  if (!asksInventory && Array.isArray(product.variants)) {
    for (const variant of product.variants as Record<string, unknown>[]) {
      if (variant && "inventory_items" in variant) {
        delete variant.inventory_items
      }
    }
  }
}

function fieldsFromQuery(req: MedusaRequest): string {
  const raw = req.query?.fields
  if (typeof raw === "string") {
    return raw
  }
  if (Array.isArray(raw)) {
    return raw.map(String).join(",")
  }
  return ""
}

/**
 * N-42: strip enrichment metadata from store product payloads and drop
 * `variants.inventory_items` unless the client asked for stock fields.
 */
export async function stripStoreProductFields(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const fields = fieldsFromQuery(req)
  const originalJson = res.json.bind(res)

  res.json = ((body: unknown) => {
    if (!body || typeof body !== "object") {
      return originalJson(body)
    }
    const payload = body as Record<string, unknown>
    if (payload.product && typeof payload.product === "object") {
      stripProduct(payload.product as Record<string, unknown>, fields)
    }
    if (Array.isArray(payload.products)) {
      for (const product of payload.products) {
        if (product && typeof product === "object") {
          stripProduct(product as Record<string, unknown>, fields)
        }
      }
    }
    return originalJson(payload)
  }) as typeof res.json

  next()
}

/**
 * N-42: product-tags must not embed the full Featured product list.
 */
export async function stripProductTagProducts(
  _req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const originalJson = res.json.bind(res)

  res.json = ((body: unknown) => {
    if (!body || typeof body !== "object") {
      return originalJson(body)
    }
    const payload = body as Record<string, unknown>
    const scrub = (tag: Record<string, unknown>) => {
      if ("products" in tag) {
        delete tag.products
      }
    }
    if (payload.product_tag && typeof payload.product_tag === "object") {
      scrub(payload.product_tag as Record<string, unknown>)
    }
    if (Array.isArray(payload.product_tags)) {
      for (const tag of payload.product_tags) {
        if (tag && typeof tag === "object") {
          scrub(tag as Record<string, unknown>)
        }
      }
    }
    return originalJson(payload)
  }) as typeof res.json

  next()
}
