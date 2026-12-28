import type { HttpTypes } from "@medusajs/types"

/** Metadata flag set in Medusa Admin once a person has checked the Urdu translation. */
export const UR_REVIEWED_KEY = "translation_ur_reviewed"

type WithMetadata = { metadata?: Record<string, unknown> | null }

export function isUrduReviewed(entity: WithMetadata | HttpTypes.StoreProduct | null | undefined) {
  const value = (entity as WithMetadata | null | undefined)?.metadata?.[UR_REVIEWED_KEY]
  return value === true || value === "true" || value === 1 || value === "1"
}

/** Product metadata keys that hold the Urdu text. */
export const UR_TITLE_KEY = "title_ur"
export const UR_DESCRIPTION_KEY = "description_ur"

/** True when the product has Urdu text (reviewed or not) in its metadata. */
export function hasUrduTranslation(entity: WithMetadata | HttpTypes.StoreProduct | null | undefined) {
  const meta = (entity as WithMetadata | null | undefined)?.metadata ?? {}
  return [UR_TITLE_KEY, UR_DESCRIPTION_KEY].some(
    (key) => typeof meta[key] === "string" && (meta[key] as string).trim() !== ""
  )
}

/**
 * Urdu copy of a product for /ur pages. Unreviewed translations are never
 * shown: a person must check the wording first.
 */
export function localizeProduct<T extends HttpTypes.StoreProduct>(product: T, locale: string): T {
  if (locale !== "ur" || !isUrduReviewed(product)) {
    return product
  }
  const meta = product.metadata ?? {}
  const title = typeof meta[UR_TITLE_KEY] === "string" ? (meta[UR_TITLE_KEY] as string).trim() : ""
  const description =
    typeof meta[UR_DESCRIPTION_KEY] === "string" ? (meta[UR_DESCRIPTION_KEY] as string).trim() : ""
  return {
    ...product,
    title: title || product.title,
    description: description || product.description,
  }
}

type TitledEntity = {
  title?: string | null
  /** Urdu title on search hits: the index only fills it once reviewed. */
  title_ur?: string | null
  metadata?: Record<string, unknown> | null
}

/** Reviewed Urdu title of a product or search hit, or null. */
export function urduTitle(entity: TitledEntity | null | undefined): string | null {
  if (!entity) return null
  const fromHit = typeof entity.title_ur === "string" ? entity.title_ur.trim() : ""
  if (fromHit) return fromHit
  if (!isUrduReviewed(entity)) return null
  const fromMeta = entity.metadata?.[UR_TITLE_KEY]
  return typeof fromMeta === "string" && fromMeta.trim() ? fromMeta.trim() : null
}

/**
 * Title to show for a product or search hit: the reviewed Urdu title on /ur
 * pages, else the English title.
 */
export function displayTitle(entity: TitledEntity | null | undefined, locale: string): string {
  const english = entity?.title ?? ""
  if (locale !== "ur") return english
  return urduTitle(entity) || english
}

/** `lang` for a title from displayTitle: "ur" when Urdu text is shown, else "en". */
export function titleLang(entity: TitledEntity | null | undefined, locale: string): "ur" | "en" {
  return locale === "ur" && urduTitle(entity) ? "ur" : "en"
}
