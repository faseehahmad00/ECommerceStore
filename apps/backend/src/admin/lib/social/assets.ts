import { storeContext } from "../store-context"
import bricolage from "../../assets/social/bricolage-grotesque-latin-wght-normal.woff2"
import mehr from "../../assets/social/mehr-nastaliq-web.woff2"
import montserrat from "../../assets/social/montserrat-latin-wght-normal.woff2"
import playfairItalic from "../../assets/social/playfair-display-latin-wght-italic.woff2"
import playfair from "../../assets/social/playfair-display-latin-wght-normal.woff2"
import sourceSans from "../../assets/social/source-sans-3-latin-wght-normal.woff2"

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

/** The store's name as a picture, until a logo is uploaded. */
export function wordmark(name: string, colour: string) {
  const width = Math.max(200, Math.round(name.length * 34))
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="80" viewBox="0 0 ${width} 80">` +
      `<text x="${width / 2}" y="58" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="54" font-weight="700" ` +
      `textLength="${width - 16}" lengthAdjust="spacingAndGlyphs" fill="${escapeXml(colour)}">${escapeXml(name)}</text></svg>`
  )
}

/** The store's first letter on its main colour, until an icon is uploaded. */
export function monogram(name: string, background: string, colour = "#ffffff") {
  const letter = escapeXml((name.trim()[0] ?? "S").toUpperCase())
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">` +
      `<rect width="240" height="240" rx="52" fill="${escapeXml(background)}"/>` +
      `<text x="120" y="172" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="150" font-weight="700" fill="${escapeXml(colour)}">${letter}</text></svg>`
  )
}

export const IMAGE_NAMES = ["mark", "mark-dark", "lockup", "lockup-dark"] as const

/**
 * Pictures the templates use, written in their HTML as `{{image.name}}`: the
 * logos from Store Front Assets, or ones made from the store's name.
 */
export function storeImages(): Record<string, string> {
  const { business, logos, theme } = storeContext().settings
  const mark = logos.icon || monogram(business.name, theme.primary)
  return {
    mark,
    "mark-dark": logos.icon || monogram(business.name, "#ffffff", theme.primary),
    lockup: logos.header || wordmark(business.name, "#1a1613"),
    "lockup-dark": logos.on_dark || wordmark(business.name, "#ffffff"),
  }
}

/**
 * Font families a template can name. A poster only carries the ones it uses.
 * "Mehr Large" is the same Urdu font drawn 25% larger.
 */
export const FONTS: Record<
  string,
  { src: string; style?: "italic"; extra?: string }[]
> = {
  "Source Sans": [{ src: sourceSans }],
  Montserrat: [{ src: montserrat }],
  Bricolage: [{ src: bricolage }],
  Playfair: [{ src: playfair }, { src: playfairItalic, style: "italic" }],
  "Mehr Nastaliq": [{ src: mehr }],
  "Mehr Large": [{ src: mehr, extra: "size-adjust:125%" }],
}
