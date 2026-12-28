import { listCategories } from "@lib/data/categories"
import { listCollections } from "@lib/data/collections"
import { listRegions } from "@lib/data/regions"
import { getBaseURL } from "@lib/util/env"
import { UCP_MCP_PATH, UCP_REST_BASE_PATH } from "@lib/ucp/ucp"
import { storeCountry, storeDescription, storeName, urduEnabled } from "@lib/store-config"
import { localizedPath } from "@lib/router/locale"

export async function GET(_request: Request) {
  const origin = getBaseURL()

  const [regions, categories, { collections }] = await Promise.all([
    // Backend hiccup: still serve the static guide rather than a 500.
    listRegions().catch(() => []),
    listCategories({ fields: "name,handle,parent_category_id", limit: 50 }).catch(() => []),
    listCollections({ fields: "title,handle", limit: "50" }).catch(() => ({ collections: [] })),
  ])

  const base = `${origin}${localizedPath("/")}`
  const currencies = Array.from(
    new Set(regions.map((r) => r.currency_code?.toUpperCase()).filter(Boolean))
  )

  const links = [
    ...categories
      .filter((c) => !c.parent_category_id)
      .map((c) => `- [${c.name}](${base}/categories/${c.handle})`),
    ...collections.map((c) => `- [${c.title}](${base}/collections/${c.handle})`),
  ]

  const urdu = urduEnabled() ? ` Urdu versions live under \`${base}/ur\`.` : ""

  const body = `# ${storeName()}

> ${storeDescription()}${currencies.length ? ` Prices in ${currencies.join(", ")}.` : ""}

Page addresses start with \`/${storeCountry()}\`, for example \`${base}/store\`.${urdu}

## Shop
- [All products](${base}/store)
- [Brands](${base}/brands)
${links.join("\n")}
- Search: ${base}/search?q={query}
- Google Merchant feed: ${origin}/feeds/google-merchant

## Buying
- Product pages contain an add-to-cart form that posts \`variant_id\` and \`quantity\` to ${base}/cart/add.
- Preselect a variant with \`?v_id={variant_id}\` on a product URL.
- Append \`.md\` to a product URL (or send \`Accept: text/markdown\`) for a Markdown version with variant IDs, prices and stock.
- Checkout link: ${origin}/buy/{variant_id}:{quantity},{variant_id}:{quantity}
- [Cart](${base}/cart)

## Policies
- [About](${base}/about)
- [Shipping information](${base}/shipping)
- [Return policy](${base}/returns)
- [Terms of service](${base}/terms)
- [Privacy policy](${base}/privacy)
- [Contact](${base}/contact)

## For agents
- [Sitemap](${origin}/sitemap.xml)
- [UCP profile](${origin}/.well-known/ucp)
- UCP MCP endpoint: ${origin}${UCP_MCP_PATH}
- UCP REST endpoint: ${origin}${UCP_REST_BASE_PATH}
`

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
