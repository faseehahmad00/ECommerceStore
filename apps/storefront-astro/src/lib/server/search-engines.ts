/**
 * Tell search engines and the CDN that pages changed:
 * - IndexNow (Bing, Yandex, Seznam, Naver; Google ignores it) for quick recrawls
 * - Cloudflare purge-by-URL so shoppers see the new price / stock straight away
 * Both are optional and skipped when their environment variables are unset.
 */
import { getBaseURL } from "@lib/util/env"

const origin = () => getBaseURL().replace(/\/$/, "")

export async function pingIndexNow(paths: string[]) {
  const key = process.env.INDEXNOW_KEY
  if (!key || !paths.length) return
  const host = new URL(origin()).host
  await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key,
      keyLocation: `${origin()}/${key}.txt`,
      urlList: paths.slice(0, 10_000).map((p) => `${origin()}${p}`),
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => {})
}

export async function purgeCloudflare(paths: string[]) {
  const zone = process.env.CLOUDFLARE_ZONE_ID
  const token = process.env.CLOUDFLARE_API_TOKEN
  if (!zone || !token || !paths.length) return
  const files = paths.map((p) => `${origin()}${p}`)
  // The API takes at most 30 URLs per call on the Free plan.
  for (let i = 0; i < files.length; i += 30) {
    await fetch(`https://api.cloudflare.com/client/v4/zones/${zone}/purge_cache`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ files: files.slice(i, i + 30) }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => {})
  }
}
