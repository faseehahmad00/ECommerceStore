import { storeSettings } from "@lib/store-config"
import { displayCategoryName } from "@lib/util/localized-names"
import { listCategories } from "./categories"

export type StoreNavCategory = {
  id: string
  name: string
  handle: string
  description?: string | null
  href: string
  /** Urdu name from the category's `name_ur` metadata; falls back to `name`. */
  nameUr: string
  /** Urdu text from the `description_ur` metadata; falls back to `description`. */
  descriptionUr?: string | null
  /** Picture chosen in Admin -> Store Front Assets, if any. */
  imageSrc: string | null
}

/** Active top-level product categories from Medusa, for the menu and home page. */
export async function listStoreCategories(): Promise<StoreNavCategory[]> {
  const categories = await listCategories({
    limit: 50,
    fields: "id,name,handle,description,is_active,metadata,*parent_category",
  })
  const images = new Map(
    storeSettings().category_images.map((entry) => [entry.handle, entry.image])
  )

  return (categories || [])
    .filter((category) => {
      const active = (category as { is_active?: boolean | null }).is_active
      return active !== false && !category.parent_category
    })
    .filter((category) => Boolean(category.handle && category.name))
    .map((category) => {
      const handle = category.handle!
      const descriptionUr = category.metadata?.description_ur
      return {
        id: category.id,
        name: category.name!,
        handle,
        description: category.description,
        href: `/categories/${handle}`,
        nameUr: displayCategoryName(category, "ur"),
        descriptionUr:
          typeof descriptionUr === "string" && descriptionUr ? descriptionUr : category.description,
        imageSrc: images.get(handle) ?? null,
      }
    })
}
