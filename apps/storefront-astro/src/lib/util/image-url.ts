/** Widths the /img endpoint will produce. Anything else is rounded up. */
export const IMAGE_WIDTHS = [160, 240, 320, 480, 640, 828, 1080] as const
export const IMAGE_QUALITIES = [60, 70, 75, 80] as const

const toBase64Url = (value: string) => {
  const b64 =
    typeof Buffer !== "undefined"
      ? Buffer.from(value, "utf8").toString("base64")
      : btoa(unescape(encodeURIComponent(value)))
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

export const fromBase64Url = (value: string) => {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/")
  return typeof Buffer !== "undefined"
    ? Buffer.from(b64, "base64").toString("utf8")
    : decodeURIComponent(escape(atob(b64)))
}

export const snapWidth = (width: number) =>
  IMAGE_WIDTHS.find((w) => w >= width) ?? IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1]

export const snapQuality = (quality: number) =>
  IMAGE_QUALITIES.reduce((best, q) =>
    Math.abs(q - quality) < Math.abs(best - quality) ? q : best
  )

/** /img/640/70/<base64url(src)>.webp */
export function imageUrl(src: string, width: number, quality = 70): string {
  if (!/^https?:\/\//.test(src)) return src
  return `/img/${snapWidth(width)}/${snapQuality(quality)}/${toBase64Url(src)}.webp`
}

/** Absolute URL for the original image in feeds and structured data. */
export const absoluteImage = (src: string | null | undefined, origin: string) =>
  !src ? undefined : /^https?:\/\//.test(src) ? src : `${origin}${src.startsWith("/") ? "" : "/"}${src}`

/** Size of the product link-preview card served by /og. */
export const SHARE_CARD = { width: 1200, height: 630 } as const

/**
 * Link-preview image (Open Graph / Twitter) for a product photo:
 * /og/<base64url(src)>.jpg, a 1200x630 JPEG card. Returns undefined for a
 * missing or relative src, so callers fall back to the site-wide card.
 */
export function shareImageUrl(src: string | null | undefined): string | undefined {
  if (!src || !/^https?:\/\//.test(src)) return undefined
  return `/og/${toBase64Url(src)}.jpg`
}
