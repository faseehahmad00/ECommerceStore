import { createHash } from "node:crypto"
import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"

import type { APIRoute } from "astro"
import sharp from "sharp"

import {
  fromBase64Url,
  IMAGE_QUALITIES,
  IMAGE_WIDTHS,
} from "@lib/util/image-url"
import { allowedSource, fetchSourceImage } from "@lib/server/product-image-source"

/**
 * Image optimiser: /img/<width>/<quality>/<base64url(source)>.webp
 * Resizes product images to WebP once, keeps the result on disk and serves it
 * as immutable so Cloudflare and browsers cache it for a year.
 */
const CACHE_DIR = path.resolve(process.env.IMAGE_CACHE_DIR || ".cache/img")
const IMMUTABLE = "public, max-age=31536000, s-maxage=31536000, immutable"

export const GET: APIRoute = async ({ params }) => {
  const width = Number(params.w)
  const quality = Number(params.q)
  const encoded = (params.file || "").replace(/\.webp$/, "")

  if (
    !IMAGE_WIDTHS.includes(width as (typeof IMAGE_WIDTHS)[number]) ||
    !IMAGE_QUALITIES.includes(quality as (typeof IMAGE_QUALITIES)[number]) ||
    !encoded
  ) {
    return new Response("Bad image request", { status: 400 })
  }

  let source: URL
  try {
    source = new URL(fromBase64Url(encoded))
  } catch {
    return new Response("Bad image source", { status: 400 })
  }
  if (!allowedSource(source)) {
    return new Response("Image host not allowed", { status: 400 })
  }

  const key = createHash("sha256")
    .update(`${source.href}|${width}|${quality}`)
    .digest("hex")
  const file = path.join(CACHE_DIR, key.slice(0, 2), `${key}.webp`)

  try {
    const cached = await readFile(file)
    return new Response(new Uint8Array(cached), {
      headers: { "Content-Type": "image/webp", "Cache-Control": IMMUTABLE },
    })
  } catch {
    // Not cached yet.
  }

  const fetched = await fetchSourceImage(source)
  if (!fetched.ok) return fetched.response
  const input = fetched.input
  let output: Buffer
  try {
    output = await sharp(input, { failOn: "none" })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer()
  } catch {
    return new Response("Image could not be processed", { status: 415 })
  }

  try {
    await mkdir(path.dirname(file), { recursive: true })
    const tmp = `${file}.${process.pid}.tmp`
    await writeFile(tmp, output)
    await rename(tmp, file)
  } catch {
    // Serving still works without the disk cache.
  }

  return new Response(new Uint8Array(output), {
    headers: { "Content-Type": "image/webp", "Cache-Control": IMMUTABLE },
  })
}
