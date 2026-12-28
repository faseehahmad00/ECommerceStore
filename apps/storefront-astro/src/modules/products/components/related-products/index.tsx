import { listProducts } from "@lib/data/products"
import { useLocale, useT } from "@lib/i18n"
import { brandHref } from "@lib/seo/brand"
import { getProductBrand } from "@lib/util/catalog"
import { displayBrand } from "@lib/util/localized-names"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Product from "../product-preview"

type RelatedProductsProps = {
  product: HttpTypes.StoreProduct
  countryCode: string
}

const RELATED_LIMIT = 8

async function fetchRelated(
  countryCode: string,
  regionId: string,
  queryParams: HttpTypes.StoreProductListParams
) {
  const { response } = await listProducts({
    countryCode,
    queryParams: {
      ...queryParams,
      region_id: regionId,
      is_giftcard: false,
      fields:
        "*variants.calculated_price,+thumbnail,+images,+metadata,*categories,*options,*options.values",
      limit: RELATED_LIMIT + 8,
    },
  })
  return response.products
}

export async function loadRelatedProducts({
  product,
  countryCode,
  region,
}: RelatedProductsProps & { region: HttpTypes.StoreRegion }): Promise<HttpTypes.StoreProduct[]> {
  const categoryIds = (product.categories ?? [])
    .map((category) => category.id)
    .filter(Boolean) as string[]
  const brand = getProductBrand(product)

  const products: HttpTypes.StoreProduct[] = []
  const seen = new Set<string>([product.id])

  const pushUnique = (candidates: HttpTypes.StoreProduct[]) => {
    for (const candidate of candidates) {
      if (seen.has(candidate.id)) {
        continue
      }
      seen.add(candidate.id)
      products.push(candidate)
      if (products.length >= RELATED_LIMIT) {
        break
      }
    }
  }

  // Same brand first, then category, then collection.
  if (brand) {
    const byBrand = (
      await fetchRelated(countryCode, region.id, { q: brand })
    ).filter((candidate) => getProductBrand(candidate) === brand)

    pushUnique(byBrand)
  }

  if (products.length < RELATED_LIMIT && categoryIds.length) {
    pushUnique(
      await fetchRelated(countryCode, region.id, {
        category_id: categoryIds,
      })
    )
  }

  if (products.length < RELATED_LIMIT && product.collection_id) {
    pushUnique(
      await fetchRelated(countryCode, region.id, {
        collection_id: [product.collection_id],
      })
    )
  }

  return products.slice(0, RELATED_LIMIT)
}

export default function RelatedProducts({
  product,
  products,
  region,
}: {
  product: HttpTypes.StoreProduct
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion
}) {
  const t = useT()
  const locale = useLocale()
  const brand = getProductBrand(product)

  if (!products.length) {
    return null
  }

  return (
    <div className="product-page-constraint">
      <div className="product-page-constraint mb-8 flex flex-col items-center text-center sm:mb-12">
        <h2 className="text-2xl font-semibold text-grey-90">{t("product.related")}</h2>
        {brand ? (
          <p className="mt-3 text-sm text-grey-60">
            <LocalizedClientLink
              href={brandHref(brand)}
              className="font-medium text-brand-700 underline"
            >
              {t("product.moreFrom", { brand: displayBrand(brand, locale, product) ?? brand })}
            </LocalizedClientLink>
          </p>
        ) : null}
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 small:grid-cols-3 medium:grid-cols-4">
        {products.map((related) => (
          <li key={related.id}>
            <Product region={region} product={related} />
          </li>
        ))}
      </ul>
    </div>
  )
}
