/**
 * The shop's own details (Admin -> Store Front Assets), readable anywhere:
 *
 * - on the server, the middleware loads them from the backend before a page
 *   renders (see lib/server/store-config.ts);
 * - in the browser, BaseLayout prints them into the page before any script runs.
 *
 * Both sides keep them on globalThis, so every function here is synchronous.
 */
import {
  DEFAULT_STOREFRONT_SETTINGS,
  formatStoreAddress,
  type StorefrontSettings,
} from "./config.ts"

export type { StorefrontSettings }
export { DEFAULT_STOREFRONT_SETTINGS }

export type StoreConfig = {
  settings: StorefrontSettings
  publishable_key: string | null
  /** Two-letter code used in every store address, e.g. "us" in /us/store. */
  country: string
  currency: string
  /** Every country the shop delivers to. */
  countries: string[]
  /** Public address of the shop, without a trailing slash. */
  site_url: string
}

export const STORE_CONFIG_KEY = "__STORE_CONFIG__"

const FALLBACK: StoreConfig = {
  settings: DEFAULT_STOREFRONT_SETTINGS,
  publishable_key: null,
  country: "us",
  currency: "usd",
  countries: ["us"],
  site_url: "http://localhost:8000",
}

const holder = globalThis as unknown as Record<string, StoreConfig | undefined>

export const storeConfig = (): StoreConfig => holder[STORE_CONFIG_KEY] ?? FALLBACK
export const setStoreConfig = (config: StoreConfig) => {
  holder[STORE_CONFIG_KEY] = config
}
export const storeSettings = (): StorefrontSettings => storeConfig().settings

export const storeCountry = () => storeConfig().country
export const storeName = () => storeSettings().business.name
export const storeShortName = () => storeSettings().business.short_name || storeName()
export const storeLegalName = () => storeSettings().business.legal_name || storeName()
export const storeDescription = () =>
  storeSettings().seo.description ||
  storeSettings().business.description ||
  storeSettings().business.tagline
export const storeAddress = () => formatStoreAddress(storeSettings().contact)
export const urduEnabled = () => storeSettings().locale.urdu_enabled

/** Urdu text when the page is Urdu and there is some, else the main text. */
export const localized = (main: string, urdu: string, locale: string) =>
  locale === "ur" && urdu ? urdu : main

/** English number and date style, as written in the shop's country. */
export const storeLocale = () => {
  try {
    return Intl.getCanonicalLocales(`en-${storeCountry().toUpperCase()}`)[0]
  } catch {
    return "en-US"
  }
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`
export const storePhone = () => storeSettings().contact.phones[0] ?? ""

/** wa.me takes the full international number, digits only. */
const whatsappDigits = (phone: string) => phone.replace(/\D/g, "").replace(/^00/, "")
export const whatsappHref = (text?: string, phone = storeSettings().contact.whatsapp[0]) =>
  phone
    ? `https://wa.me/${whatsappDigits(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`
    : null

export type StoreImage = { src: string; width: number; height: number }

/** Neutral artwork shipped in public/brand, used until the shop uploads its own. */
const PLACEHOLDER = {
  icon: "/brand/icon.png",
  share: "/brand/share.jpg",
}

/** Uploaded logos. Empty means the shop has none: show its name as text. */
export const storeLogo = (kind: "header" | "hero") => storeSettings().logos[kind]
export const storeIcon = () => storeSettings().logos.icon || PLACEHOLDER.icon
export const storeFavicon = () =>
  storeSettings().logos.favicon || storeSettings().logos.icon || PLACEHOLDER.icon
export const storeShareImage = () => storeSettings().logos.share_image || PLACEHOLDER.share

export const socialProfiles = () =>
  Object.values(storeSettings().social).filter(Boolean)

/* ---------------------------------------------------------------- colours */

const channels = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16))

const mix = (hex: string, other: number, share: number) =>
  channels(hex).map((value) => Math.round(value * (1 - share) + other * share))

const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((value) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The main colour, darkened until white button text on it is readable (4.5:1). */
export const readablePrimary = (hex: string) => {
  for (let share = 0; share < 1; share += 0.05) {
    const rgb = mix(hex, 0, share)
    if (1.05 / (luminance(rgb) + 0.05) >= 4.5) {
      return `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`
    }
  }
  return "#000000"
}

/** CSS variables behind Tailwind's `brand-*` colours (see tailwind.config.cjs). */
export const themeCss = () => {
  const { primary, hero_background } = storeSettings().theme
  const base = readablePrimary(primary)
  const shades: Record<string, number[]> = {
    50: mix(base, 255, 0.93),
    100: mix(base, 255, 0.84),
    200: mix(base, 255, 0.66),
    300: mix(base, 255, 0.48),
    500: mix(base, 255, 0.14),
    600: channels(base),
    700: mix(base, 0, 0.18),
    800: mix(base, 0, 0.34),
  }
  const variables = Object.entries(shades).map(
    ([name, rgb]) => `--brand-${name}:${rgb.join(" ")}`
  )
  return `:root{${variables.join(";")};--hero-background:${hero_background}}`
}

/** What the browser gets: long page texts are only needed while rendering. */
export const browserStoreConfig = (): StoreConfig => {
  const config = storeConfig()
  const { settings } = config
  return {
    ...config,
    settings: {
      ...settings,
      pages: DEFAULT_STOREFRONT_SETTINGS.pages,
      category_images: [],
      urdu: {
        ...DEFAULT_STOREFRONT_SETTINGS.urdu,
        tagline: settings.urdu.tagline,
        announcement: settings.urdu.announcement,
      },
    },
  }
}
