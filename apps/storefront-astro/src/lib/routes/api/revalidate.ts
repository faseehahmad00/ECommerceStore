import { sdk } from "@lib/config"
import { after, revalidatePath, revalidateTag } from "@lib/server/cache"
import { NextResponse, type NextRequest } from "@lib/server/next-server"
import { pingIndexNow, purgeCloudflare } from "@lib/server/search-engines"
import { refreshStoreConfig } from "@lib/server/store-config"
import { localizedPath, siteLocales } from "@lib/router/locale"
import { timingSafeEqual } from "crypto"

type RevalidateBody = {
  tags?: string[]
  paths?: string[]
  /** Products that changed: their pages are purged and sent to IndexNow. */
  product_ids?: string[]
}

function secretsMatch(provided: string, expected: string): boolean {
  try {
    const a = Buffer.from(provided)
    const b = Buffer.from(expected)
    return a.length === b.length && timingSafeEqual(a, b)
  } catch {
    return false
  }
}

function authorize(request: NextRequest): boolean {
  const secret = process.env.REVALIDATE_SECRET
  if (!secret) return false
  const header = request.headers.get("authorization") || ""
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : ""
  return Boolean(bearer) && secretsMatch(bearer, secret)
}

const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && !!v) : []

async function productPaths(ids: string[]) {
  if (!ids.length) return []
  try {
    const { products } = await sdk.client.fetch<{ products: { handle: string }[] }>(
      "/store/products",
      { query: { id: ids.slice(0, 100), fields: "handle", limit: 100 } }
    )
    return products.flatMap((p) =>
      siteLocales().map((locale) => localizedPath(`/products/${p.handle}`, locale))
    )
  } catch {
    return []
  }
}

export async function POST(request: NextRequest) {
  if (!authorize(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  let body: RevalidateBody = {}
  try {
    body = (await request.json()) as RevalidateBody
  } catch {
    body = {}
  }

  const tags = Array.isArray(body.tags) ? strings(body.tags) : ["products"]
  const paths = strings(body.paths)
  const productIds = strings(body.product_ids)

  if (tags.includes("store-config")) {
    await refreshStoreConfig()
  }
  for (const tag of [...tags, ...productIds.map((id) => `product-${id}`)]) {
    revalidateTag(tag)
  }
  for (const path of paths) {
    revalidatePath(path)
  }

  after(async () => {
    const changed = await productPaths(productIds)
    await Promise.all([purgeCloudflare([...changed, ...paths]), pingIndexNow(changed)])
  })

  return NextResponse.json({ revalidated: true, tags, paths, product_ids: productIds, now: Date.now() })
}
