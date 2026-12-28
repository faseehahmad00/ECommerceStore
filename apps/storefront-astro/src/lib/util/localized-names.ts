type WithBrand = { brand_ur?: unknown; metadata?: Record<string, unknown> | null }

/** Urdu brand name from the product (metadata `brand_ur`) or its search hit. */
export function brandNameUr(entity: WithBrand | null | undefined): string | null {
  const value = entity?.brand_ur ?? entity?.metadata?.brand_ur
  return typeof value === "string" && value.trim() ? value.trim() : null
}

/** The brand to show: Urdu on Urdu pages when the product has one, else the main name. */
export function displayBrand(
  brand: string | null | undefined,
  locale: string,
  entity?: WithBrand | null
): string | null {
  if (!brand) return null
  return (locale === "ur" && brandNameUr(entity)) || brand
}

/** `lang` for a label from displayBrand. */
export function brandLang(locale: string, entity?: WithBrand | null): "ur" | "en" {
  return locale === "ur" && brandNameUr(entity) ? "ur" : "en"
}

type WithName = { name?: string | null; metadata?: Record<string, unknown> | null }

/** Category name: metadata `name_ur` on Urdu pages when set, else the name. */
export function displayCategoryName(category: WithName, locale: string): string {
  const urdu = category.metadata?.name_ur
  return (locale === "ur" && typeof urdu === "string" && urdu.trim()) || category.name || ""
}
