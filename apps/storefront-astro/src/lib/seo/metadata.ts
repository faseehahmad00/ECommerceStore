import { storeShortName } from "@lib/store-config"

/**
 * Page metadata: the subset of fields the storefront uses, rendered into
 * <head> by components/SeoHead.astro.
 */
export type OgImage =
  | string
  | { url: string; width?: number; height?: number; alt?: string; type?: string }

export type Robots = {
  index?: boolean
  follow?: boolean
  googleBot?: { index?: boolean; follow?: boolean; [key: string]: unknown }
  [key: string]: unknown
}

export type Metadata = {
  title?: string | { default: string; template?: string; absolute?: string }
  description?: string
  applicationName?: string
  metadataBase?: URL
  alternates?: {
    canonical?: string
    languages?: Record<string, string>
  }
  robots?: Robots
  openGraph?: {
    type?: string
    title?: string
    description?: string
    url?: string
    siteName?: string
    locale?: string
    alternateLocale?: string[]
    images?: OgImage[]
    [key: string]: unknown
  }
  twitter?: {
    card?: string
    title?: string
    description?: string
    images?: string[]
  }
  verification?: { google?: string; other?: Record<string, string> }
  other?: Record<string, string>
  icons?: unknown
}

const TITLE_MAX = 65

export const resolveTitle = (title: Metadata["title"], siteName: string) => {
  if (!title) return siteName
  if (typeof title === "string") {
    if (title === siteName || title.endsWith(`| ${siteName}`)) return title
    // Google shows about 60 characters: shorten the brand suffix before the title gets cut.
    const full = `${title} | ${siteName}`
    if (full.length <= TITLE_MAX) return full
    const short = `${title} | ${storeShortName()}`
    return short.length <= TITLE_MAX ? short : title
  }
  return title.absolute ?? title.default
}

export const robotsContent = (robots?: Robots) => {
  if (!robots) return "index, follow, max-image-preview:large, max-snippet:-1"
  const parts = [
    robots.index === false ? "noindex" : "index",
    robots.follow === false ? "nofollow" : "follow",
  ]
  if (robots.index !== false) parts.push("max-image-preview:large", "max-snippet:-1")
  return parts.join(", ")
}
