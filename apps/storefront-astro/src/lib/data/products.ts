"use server"

import { sdk } from "@lib/config"
import { isTransientBackendError } from "@lib/util/backend-availability"
import { OptionValueIds } from "@lib/util/product-option-filters"
import { sortProducts } from "@lib/util/sort-products"
import { HttpTypes } from "@medusajs/types"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import { getAuthHeaders, getPublicCacheOptions } from "./cookies"
import { getRegion, retrieveRegion } from "./regions"

type ProductListQueryParams = (HttpTypes.FindParams &
  HttpTypes.StoreProductListParams) & {
  options?: string[]
  option_value_id?: string | string[]
}

export type ListProductsResult = {
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: ProductListQueryParams
  /** Medusa blip — caller should show a soft unavailable state, not 500. */
  unavailable?: boolean
}

export const listProducts = async ({
  pageParam = 1,
  queryParams,
  countryCode,
  regionId,
}: {
  pageParam?: number
  queryParams?: ProductListQueryParams
  countryCode?: string
  regionId?: string
}): Promise<ListProductsResult> => {
  if (!countryCode && !regionId) {
    throw new Error("Country code or region ID is required")
  }

  const limit = queryParams?.limit || 12
  const _pageParam = Math.max(pageParam, 1)
  const offset = _pageParam === 1 ? 0 : (_pageParam - 1) * limit

  let region: HttpTypes.StoreRegion | undefined | null

  try {
    if (countryCode) {
      region = await getRegion(countryCode)
    } else {
      region = await retrieveRegion(regionId!)
    }
  } catch (error) {
    if (isTransientBackendError(error)) {
      return {
        response: { products: [], count: 0 },
        nextPage: null,
        unavailable: true,
      }
    }
    throw error
  }

  if (!region) {
    return {
      response: { products: [], count: 0 },
      nextPage: null,
    }
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = await getPublicCacheOptions("products")

  try {
    return await sdk.client
      .fetch<{ products: HttpTypes.StoreProduct[]; count: number }>(
        `/store/products`,
        {
          method: "GET",
          query: {
            limit,
            offset,
            region_id: region?.id,
            fields:
              "*variants.calculated_price,+variants.inventory_quantity,*variants.images,*variants.options,*options,*options.values,+metadata,+tags,+thumbnail,*images,*categories,",
            ...queryParams,
          },
          headers,
          next,
        }
      )
      .then(({ products, count }) => {
        const nextPage = count > offset + limit ? pageParam + 1 : null

        return {
          response: {
            products,
            count,
          },
          nextPage: nextPage,
          queryParams,
        }
      })
  } catch (error) {
    if (isTransientBackendError(error)) {
      return {
        response: { products: [], count: 0 },
        nextPage: null,
        queryParams,
        unavailable: true,
      }
    }
    throw error
  }
}

/**
 * This will fetch 100 products to the Next.js cache and sort them based on the sortBy parameter.
 * It will then return the paginated products based on the page and limit parameters.
 */
export const listProductsWithSort = async ({
  page = 0,
  queryParams,
  sortBy = "created_at",
  countryCode,
  optionValueIds,
}: {
  page?: number
  queryParams?: ProductListQueryParams
  sortBy?: SortOptions
  countryCode: string
  optionValueIds?: OptionValueIds
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: ProductListQueryParams
}> => {
  const limit = queryParams?.limit || 12
  const optionFilters = Array.from(
    new Set((optionValueIds || []).filter(Boolean))
  )

  // Store API clamps limit at 50 — page through for featured_rank so we do not
  // silently sort only the first page (same pattern as loadFeaturedCollection).
  const PAGE = 50
  const maxPages = sortBy === "featured_rank" ? 20 : 2
  const allProducts: HttpTypes.StoreProduct[] = []
  let apiCount = 0
  for (let pageParam = 1; pageParam <= maxPages; pageParam++) {
    const {
      response: { products: pageProducts, count },
    } = await listProducts({
      pageParam,
      queryParams: {
        ...queryParams,
        ...(optionFilters.length ? { option_value_id: optionFilters } : {}),
        limit: PAGE,
      },
      countryCode,
    })
    apiCount = count
    allProducts.push(...pageProducts)
    if (!pageProducts.length || allProducts.length >= count) {
      break
    }
  }

  const sortedProducts = sortProducts(allProducts, sortBy)

  const pageParam = (page - 1) * limit

  const filteredCount =
    sortBy === "featured_rank"
      ? sortedProducts.length
      : Math.max(apiCount ?? allProducts.length, allProducts.length)

  const nextPage = filteredCount > pageParam + limit ? pageParam + limit : null

  const paginatedProducts = sortedProducts.slice(pageParam, pageParam + limit)

  return {
    response: {
      products: paginatedProducts,
      count: filteredCount,
    },
    nextPage,
    queryParams,
  }
}
