import { getCollectionByHandle } from "@lib/data/collections"
import { listProducts } from "@lib/data/products"
import { useT } from "@lib/i18n"
import { getProductBrand } from "@lib/util/catalog"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ProductPreview from "@modules/products/components/product-preview"

const SHELF_LIMIT = 16
const FEATURED_PAGE_SIZE = 50
const MAX_FEATURED_PAGES = 40
const PRODUCT_FIELDS =
  "*variants.calculated_price,+variants.inventory_quantity,+images,+metadata,+options,+options.values,+thumbnail"

/** Stable daily order: varies the shelf without making every render different. */
function dailyShuffle<T extends { id?: string }>(items: T[]): T[] {
  const day = Math.floor(Date.now() / 86_400_000)
  const score = (id = "") => {
    let h = day
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
    return h
  }
  return items.slice().sort((a, b) => score(a.id) - score(b.id))
}

async function loadFeaturedCollection(regionId: string): Promise<HttpTypes.StoreProduct[]> {
  const collection = await getCollectionByHandle("featured")
  if (!collection?.id) {
    return []
  }

  const collected: HttpTypes.StoreProduct[] = []
  const seen = new Set<string>()

  for (let page = 1; page <= MAX_FEATURED_PAGES; page++) {
    const {
      response: { products },
      nextPage,
    } = await listProducts({
      regionId,
      pageParam: page,
      queryParams: {
        collection_id: [collection.id],
        limit: FEATURED_PAGE_SIZE,
        fields: PRODUCT_FIELDS,
      },
    })

    let added = 0
    for (const product of products || []) {
      if (!product.id || seen.has(product.id)) continue
      seen.add(product.id)
      collected.push(product)
      added += 1
    }

    if (!nextPage || !(products || []).length || added === 0) break
  }

  return collected.filter(
    (product) =>
      (!product.status || product.status === "published") &&
      Boolean(product.thumbnail || product.images?.some((image) => image.url))
  )
}

/** Fallback when the Featured collection is empty: recent products with images. */
async function loadRecentFallback(regionId: string): Promise<HttpTypes.StoreProduct[]> {
  const {
    response: { products },
  } = await listProducts({
    regionId,
    queryParams: { fields: PRODUCT_FIELDS, limit: 40, order: "-updated_at" },
  })

  const withImages = (products || []).filter((product) =>
    Boolean(product.thumbnail || product.images?.some((item) => item.url))
  )
  // First one product per brand for variety, then fill the shelf.
  const featured: HttpTypes.StoreProduct[] = []
  const seenBrands = new Set<string>()
  for (const product of withImages) {
    const brand = getProductBrand(product)
    if (brand && seenBrands.has(brand)) continue
    if (brand) seenBrands.add(brand)
    featured.push(product)
  }
  for (const product of withImages) {
    if (featured.length >= SHELF_LIMIT) break
    if (!featured.includes(product)) featured.push(product)
  }

  return featured.slice(0, SHELF_LIMIT)
}

export type FeaturedShelf = { products: HttpTypes.StoreProduct[]; fromCollection: boolean }

export async function loadFeaturedShelf(region: HttpTypes.StoreRegion): Promise<FeaturedShelf> {
  const fromCollection = await loadFeaturedCollection(region.id)
  if (fromCollection.length) {
    return { products: dailyShuffle(fromCollection).slice(0, SHELF_LIMIT), fromCollection: true }
  }
  return { products: (await loadRecentFallback(region.id)).slice(0, SHELF_LIMIT), fromCollection: false }
}

export default function LatestProducts({
  shelf,
  region,
}: {
  shelf: FeaturedShelf
  region: HttpTypes.StoreRegion
}) {
  const t = useT()

  if (!shelf.products.length) {
    return null
  }

  return (
    <section className="content-container py-10 sm:py-14" aria-labelledby="home-featured">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
            {t("home.featured.eyebrow")}
          </p>
          <h2 id="home-featured" className="mt-2 text-2xl font-semibold text-grey-90">
            {t("home.featured.title")}
          </h2>
        </div>
        <LocalizedClientLink
          href={shelf.fromCollection ? "/collections/featured" : "/store"}
          className="text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          {shelf.fromCollection ? t("home.featured.all") : t("home.featured.browse")}
        </LocalizedClientLink>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4">
        {shelf.products.map((product, index) => (
          <li key={product.id} style={index >= 8 ? { contentVisibility: "auto" } : undefined}>
            <ProductPreview product={product} region={region} isFeatured priority={index < 2} />
          </li>
        ))}
      </ul>
    </section>
  )
}
