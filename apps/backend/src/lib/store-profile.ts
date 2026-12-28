import type { MedusaContainer } from "@medusajs/framework/types"
import { STOREFRONT_SETTINGS_MODULE } from "../modules/storefront-settings"
import {
  DEFAULT_STOREFRONT_SETTINGS,
  formatStoreAddress,
  isTimeZone,
  normalizeStorefrontSettings,
  type StorefrontSettings,
} from "../modules/storefront-settings/config"
import type StorefrontSettingsModuleService from "../modules/storefront-settings/service"

/** How long emails and reports may use the settings they last read. */
const TTL_MS = 30_000

/** Defaults for a store that has not saved Store Front Assets yet. */
export function defaultStorefrontSettings(): StorefrontSettings {
  const timezone = process.env.STORE_TIMEZONE?.trim() || ""
  return normalizeStorefrontSettings({
    business: { name: process.env.STORE_NAME?.trim() || DEFAULT_STOREFRONT_SETTINGS.business.name },
    contact: { email: process.env.STORE_EMAIL?.trim() || "" },
    locale: { timezone: isTimeZone(timezone) ? timezone : undefined },
  })
}

let current: { settings: StorefrontSettings; readAt: number } | undefined

/**
 * The settings as last read. Email templates and formatters are plain
 * functions, so callers run `loadStoreProfile` first.
 */
export const storeProfile = (): StorefrontSettings =>
  current?.settings ?? defaultStorefrontSettings()

/** Makes the next read go to the database (after a save). */
export const forgetStoreProfile = () => {
  current = undefined
}

export async function loadStoreProfile(container: MedusaContainer): Promise<StorefrontSettings> {
  if (current && Date.now() - current.readAt < TTL_MS) {
    return current.settings
  }
  const service: StorefrontSettingsModuleService = container.resolve(STOREFRONT_SETTINGS_MODULE)
  const [row] = await service.listStorefrontSettings({}, { take: 1, order: { created_at: "ASC" } })
  const settings = row
    ? normalizeStorefrontSettings(row.data, defaultStorefrontSettings())
    : defaultStorefrontSettings()
  current = { settings, readAt: Date.now() }
  return settings
}

export const storeName = () => storeProfile().business.name
export const storeTimezone = () => storeProfile().locale.timezone
export const storeAddress = () => formatStoreAddress(storeProfile().contact)
export const storeEmail = () => storeProfile().contact.email
export const orderNotificationEmail = () =>
  storeProfile().contact.order_email || storeProfile().contact.email

/** Two-letter country the storefront opens on. */
export const storeCountry = () => (process.env.STORE_COUNTRY || "us").trim().toLowerCase()
export const storeCurrency = () => (process.env.STORE_CURRENCY || "usd").trim().toLowerCase()

/** Number and date style: English, as written in the store's country. */
export const storeLocale = () => {
  const locale = `en-${storeCountry().toUpperCase()}`
  try {
    return Intl.getCanonicalLocales(locale)[0]
  } catch {
    return "en-US"
  }
}

const trimSlash = (value: string) => value.replace(/\/+$/, "")

/** Public address of the storefront, without a trailing slash. */
export const storefrontUrl = () => trimSlash(process.env.STOREFRONT_URL || "http://localhost:8000")
/** Public address of this server, without a trailing slash. */
export const backendUrl = () => trimSlash(process.env.BACKEND_URL || "http://localhost:9000")
/** Public address of the admin, e.g. https://admin.example.com/app. */
export const adminUrl = () => `${backendUrl()}/app`

/** Address of a storefront page: storefrontPage("/account"). */
export const storefrontPage = (path = "/") =>
  `${storefrontUrl()}/${storeCountry()}${path === "/" ? "" : path}`

/** Uploaded files have full links already; built-in ones live on the storefront. */
export const absoluteAssetUrl = (value: string) =>
  value.startsWith("/") ? `${storefrontUrl()}${value}` : value

/** Placeholder domain for shoppers who check out without an email address. */
export const GUEST_EMAIL_SUFFIX = "@guest.store.invalid"

/** Placeholder checkout emails: never send customer mail there. */
export function isGuestCheckoutEmail(email?: string | null): boolean {
  return typeof email === "string" && email.toLowerCase().endsWith(GUEST_EMAIL_SUFFIX)
}
