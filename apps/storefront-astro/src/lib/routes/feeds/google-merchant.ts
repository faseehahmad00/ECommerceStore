import { sdk } from "@lib/config"
import { getRegion } from "@lib/data/regions"
import { localizedPath } from "@lib/router/locale"
import { storeCountry, storeDescription, storeName } from "@lib/store-config"
import { getProductBrand } from "@lib/util/catalog"
import { getBaseURL } from "@lib/util/env"
import { getProductPrice } from "@lib/util/get-product-price"
import { absoluteImage } from "@lib/util/image-url"
import { isVariantInStock } from "@lib/util/inventory"
import { plainDescription } from "@lib/util/product-description-text"
import type { HttpTypes } from "@medusajs/types"

const PAGE_SIZE = 50
const MAX_PRODUCTS = 5000

const xmlEscape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

async function listFeedProducts(regionId: string) {
  const all: HttpTypes.StoreProduct[] = []
  while (all.length < MAX_PRODUCTS) {
    const { products, count } = await sdk.client.fetch<HttpTypes.StoreProductListResponse>(
      "/store/products",
      {
        query: {
          limit: PAGE_SIZE,
          offset: all.length,
          region_id: regionId,
          fields:
            "id,title,handle,description,thumbnail,+metadata,*variants.calculated_price,+variants.inventory_quantity",
        },
      }
    )
    all.push(...products)
    if (!products.length || all.length >= count) break
  }
  return all
}

/**
 * Product feed for Google Merchant Center (RSS 2.0 + g: namespace). Submit
 * `/feeds/google-merchant` there.
 */
export async function GET() {
  const origin = getBaseURL()
  const region = await getRegion(storeCountry())
  const products = region ? await listFeedProducts(region.id) : []

  const items = products.flatMap((product) => {
    const price = getProductPrice({ product }).cheapestPrice
    if (!product.handle || !price) return []
    const title = product.title || product.handle
    const description = plainDescription(product.description).slice(0, 5000) || title
    const image = absoluteImage(product.thumbnail, origin)
    const brand = getProductBrand(product)
    const amount = (value: number) => `${value.toFixed(2)} ${price.currency_code.toUpperCase()}`
    const fields: [string, string | null | undefined][] = [
      ["id", product.id],
      ["title", title],
      ["description", description],
      ["link", `${origin}${localizedPath(`/products/${product.handle}`)}`],
      ["condition", "new"],
      ["availability", product.variants?.some(isVariantInStock) ? "in_stock" : "out_of_stock"],
      ["price", amount(price.original_price_number)],
      [
        "sale_price",
        price.calculated_price_number < price.original_price_number
          ? amount(price.calculated_price_number)
          : null,
      ],
      ["image_link", image],
      ["brand", brand],
    ]
    return [
      `    <item>\n${fields
        .filter(([, value]) => value)
        .map(([name, value]) => `      <g:${name}>${xmlEscape(value!)}</g:${name}>`)
        .join("\n")}\n    </item>`,
    ]
  })

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${xmlEscape(storeName())} product feed</title>
    <link>${xmlEscape(origin)}</link>
    <description>${xmlEscape(storeDescription())}</description>
${items.join("\n")}
  </channel>
</rss>`

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
