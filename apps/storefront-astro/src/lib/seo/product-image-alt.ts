import { getProductBrand, optionLabels } from "@lib/util/catalog"
import { displayBrand } from "@lib/util/localized-names"
import { displayTitle } from "@lib/util/translation-status"
import { HttpTypes } from "@medusajs/types"

/**
 * Descriptive alt text for product images (title · brand · choices), with
 * the reviewed Urdu title and Urdu brand name on /ur pages.
 */
export function productImageAlt(
  product: HttpTypes.StoreProduct | null | undefined,
  index = 0,
  locale = "en"
): string {
  const title = displayTitle(product, locale).trim()
  const brand = displayBrand(getProductBrand(product), locale, product)
  const choices = optionLabels(product).slice(0, 2).join(", ")
  const parts = [title, brand, choices].filter(Boolean)
  const base = parts.join(" · ")
  return index > 0 ? `${base} (image ${index + 1})` : base
}
