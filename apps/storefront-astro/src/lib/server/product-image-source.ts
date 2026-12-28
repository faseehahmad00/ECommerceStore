/**
 * Product image sources the /img and /og routes may fetch: product files from
 * our own backend (`/static/…`), the sample products and IMAGE_HOSTS (a comma-
 * separated list, for a store that keeps its files on S3 or a CDN). Exact origins (host and
 * port), so the routes cannot be used to probe other local services or to fill
 * the disk cache with other people's images.
 */
const originOf = (value: string | undefined) => {
  try {
    return value ? new URL(value).origin : null
  } catch {
    return null
  }
}

const STATIC_ORIGINS = new Set(
  [
    originOf(process.env.BACKEND_URL || "http://localhost:9000"),
    originOf(process.env.PUBLIC_MEDUSA_BACKEND_URL),
    originOf(process.env.MEDUSA_BACKEND_INTERNAL_URL),
  ].filter((origin): origin is string => Boolean(origin))
)

const IMAGE_HOSTS = new Set([
  "medusa-public-images.s3.eu-west-1.amazonaws.com",
  ...(process.env.IMAGE_HOSTS ?? "").split(",").map((host) => host.trim()).filter(Boolean),
])

/** Pictures on another server can be slow the first time; afterwards they are cached. */
const TIMEOUT_MS = 30_000

/** Largest source image we will download and resize. */
export const MAX_SOURCE_BYTES = 15 * 1024 * 1024

export const allowedSource = (source: URL) => {
  if (!/^https?:$/.test(source.protocol)) return false
  if (STATIC_ORIGINS.has(source.origin) && source.pathname.startsWith("/static/")) {
    return true
  }
  return source.protocol === "https:" && IMAGE_HOSTS.has(source.host)
}

/** Fetch backend-hosted files over the internal network instead of the public one. */
export const internalSource = (source: URL) => {
  const internal = process.env.MEDUSA_BACKEND_INTERNAL_URL
  if (internal && STATIC_ORIGINS.has(source.origin) && source.pathname.startsWith("/static/")) {
    return new URL(source.pathname + source.search, internal)
  }
  return source
}

export type SourceResult =
  | { ok: true; input: Buffer }
  | { ok: false; response: Response }

/** Download an allowed source image, with a timeout and a size cap. */
export async function fetchSourceImage(source: URL): Promise<SourceResult> {
  let upstream: Response
  let input: Buffer | undefined
  try {
    upstream = await fetch(internalSource(source), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: "error",
    })
    if (upstream.ok && Number(upstream.headers.get("content-length") || 0) <= MAX_SOURCE_BYTES) {
      input = Buffer.from(await upstream.arrayBuffer())
    }
  } catch {
    return {
      ok: false,
      response: new Response("Image unavailable", {
        status: 504,
        headers: { "Cache-Control": "no-store" },
      }),
    }
  }
  if (!upstream.ok) {
    return {
      ok: false,
      response: new Response("Image not found", {
        status: upstream.status === 404 ? 404 : 502,
        headers: { "Cache-Control": "public, max-age=300" },
      }),
    }
  }
  if (!input || input.byteLength > MAX_SOURCE_BYTES) {
    return { ok: false, response: new Response("Image too large", { status: 413 }) }
  }
  return { ok: true, input }
}
