import { createHash } from "node:crypto"
import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"

import type { APIRoute } from "astro"
import sharp, { type OverlayOptions } from "sharp"

import { allowedSource, fetchSourceImage } from "@lib/server/product-image-source"
import { storeLogo } from "@lib/store-config"
import { getBaseURL } from "@lib/util/env"
import { fromBase64Url, SHARE_CARD } from "@lib/util/image-url"

/**
 * Link-preview card for a product: /og/<base64url(source)>.jpg
 * The product photo is centred on a white 1200x630 card with the store logo
 * in the corner. JPEG, because WhatsApp and LinkedIn do not reliably show
 * WebP previews, and kept small so WhatsApp shows the large preview.
 */
const CACHE_DIR = path.resolve(process.env.IMAGE_CACHE_DIR || ".cache/img", "og")
const IMMUTABLE = "public, max-age=31536000, s-maxage=31536000, immutable"
const VERSION = "v1"
const PHOTO_BOX = 560
const LOGO_WIDTH = 230
const MARGIN = 28

const LOGO_HEIGHT = 110

/** The shop's logo from Admin -> Store Front Assets, if there is one. */
const loadLogo = async (address: string) => {
  if (!address) return null
  try {
    const source = new URL(address, getBaseURL())
    if (!allowedSource(source)) return null
    const fetched = await fetchSourceImage(source)
    if (!fetched.ok) return null
    return await sharp(fetched.input)
      .resize({ width: LOGO_WIDTH, height: LOGO_HEIGHT, fit: "inside" })
      .png()
      .toBuffer({ resolveWithObject: true })
  } catch {
    return null
  }
}

export const GET: APIRoute = async ({ params }) => {
  const encoded = (params.file || "").replace(/\.jpg$/, "")
  if (!encoded || encoded === params.file) {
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

  const logoAddress = storeLogo("header")
  const key = createHash("sha256").update(`${VERSION}|${logoAddress}|${source.href}`).digest("hex")
  const file = path.join(CACHE_DIR, key.slice(0, 2), `${key}.jpg`)
  try {
    const cached = await readFile(file)
    return new Response(new Uint8Array(cached), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": IMMUTABLE },
    })
  } catch {
    // Not cached yet.
  }

  const fetched = await fetchSourceImage(source)
  if (!fetched.ok) return fetched.response

  let output: Buffer
  try {
    const photo = await sharp(fetched.input, { failOn: "none" })
      .rotate()
      .flatten({ background: "#ffffff" })
      .resize({ width: PHOTO_BOX, height: PHOTO_BOX, fit: "inside", withoutEnlargement: false })
      .png()
      .toBuffer({ resolveWithObject: true })
    const layers: OverlayOptions[] = [
      {
        input: photo.data,
        left: Math.round((SHARE_CARD.width - photo.info.width) / 2),
        top: Math.round((SHARE_CARD.height - photo.info.height) / 2),
      },
    ]
    const logo = await loadLogo(logoAddress)
    if (logo) {
      layers.push({
        input: logo.data,
        left: SHARE_CARD.width - logo.info.width - MARGIN,
        top: SHARE_CARD.height - logo.info.height - MARGIN,
      })
    }
    output = await sharp({
      create: {
        width: SHARE_CARD.width,
        height: SHARE_CARD.height,
        channels: 3,
        background: "#ffffff",
      },
    })
      .composite(layers)
      .jpeg({ quality: 82, mozjpeg: true })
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
    headers: { "Content-Type": "image/jpeg", "Cache-Control": IMMUTABLE },
  })
}
