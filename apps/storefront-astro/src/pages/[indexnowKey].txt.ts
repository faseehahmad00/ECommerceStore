import type { APIRoute } from "astro"

/** IndexNow ownership file: https://<your shop>/<INDEXNOW_KEY>.txt */
export const GET: APIRoute = ({ params }) => {
  const key = process.env.INDEXNOW_KEY
  if (!key || params.indexnowKey !== key) {
    return new Response("Not found", { status: 404 })
  }
  return new Response(key, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" },
  })
}
