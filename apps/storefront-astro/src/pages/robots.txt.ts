import { getBaseURL } from "@lib/util/env"
import type { APIRoute } from "astro"

/**
 * One `User-agent: *` group. Cloudflare's "Managed robots.txt" must be off,
 * or it prepends a second group that blocks AI crawlers the llms.txt invites.
 */
export const GET: APIRoute = () => {
  const origin = getBaseURL().replace(/\/$/, "")
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /*/cart",
    "Disallow: /*/checkout",
    "Disallow: /*/account",
    "Disallow: /*/order/",
    "Disallow: /*/search",
    "Disallow: /buy/",
    "Disallow: /api/",
    "Disallow: /medusa-api/",
    "Disallow: /*?*sort=",
    "Disallow: /*?*product[",
    "Disallow: /*?*product%5B",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n")
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
