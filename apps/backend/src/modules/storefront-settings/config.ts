/**
 * Everything a shop owner can change about the storefront from
 * Admin -> Store Front Assets: names, logos, images, colours, contact details,
 * page texts and checkout options.
 *
 * This file has no imports on purpose. The server, the admin page and the
 * storefront all use it, and the storefront keeps an identical copy at
 * apps/storefront-astro/src/lib/store-config/config.ts (a unit test there
 * fails when the two differ).
 */

export type StoreLink = { label: string; href: string }
export type StoreFaq = {
  question: string
  answer: string
  question_ur: string
  answer_ur: string
}
export type StoreCategoryImage = { handle: string; image: string }

export type StorefrontSettings = {
  business: {
    name: string
    short_name: string
    legal_name: string
    tagline: string
    description: string
    founded_year: string
  }
  locale: {
    /** IANA name, e.g. "Europe/Berlin". Used for reports and dates in emails. */
    timezone: string
    urdu_enabled: boolean
  }
  logos: {
    header: string
    on_dark: string
    hero: string
    icon: string
    favicon: string
    email: string
    share_image: string
  }
  theme: {
    primary: string
    hero_background: string
  }
  contact: {
    email: string
    order_email: string
    phones: string[]
    whatsapp: string[]
    address_line: string
    city: string
    region: string
    postal_code: string
    country: string
    hours: string
    map_url: string
    map_embed_url: string
  }
  social: {
    facebook: string
    instagram: string
    tiktok: string
    youtube: string
    x: string
    linkedin: string
    pinterest: string
  }
  header: {
    announcement: string
    links: StoreLink[]
  }
  home: {
    eyebrow: string
    title: string
    text: string
    button_label: string
    button_href: string
    hero_image: string
    highlights: string[]
    band_title: string
    band_text: string
    show_brands: boolean
  }
  category_images: StoreCategoryImage[]
  pages: {
    about_title: string
    about_image: string
    about_md: string
    shipping_md: string
    returns_md: string
    terms_md: string
    privacy_md: string
    faqs: StoreFaq[]
  }
  checkout: {
    cash_on_delivery: boolean
    bank_transfer: boolean
    bank_name: string
    account_title: string
    account_number: string
    iban: string
    bank_instructions: string
    /** 0 turns the discount off. */
    bank_discount_percent: number
  }
  seo: {
    title: string
    description: string
  }
  footer: {
    note: string
    credit_label: string
    credit_url: string
  }
  /** Urdu versions of the texts above. Empty ones fall back to the main text. */
  urdu: {
    tagline: string
    announcement: string
    home_title: string
    home_text: string
    about_md: string
    shipping_md: string
    returns_md: string
    terms_md: string
    privacy_md: string
  }
}

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  business: {
    name: "My Store",
    short_name: "",
    legal_name: "",
    tagline: "Quality products, delivered to your door.",
    description: "",
    founded_year: "",
  },
  locale: { timezone: "UTC", urdu_enabled: false },
  logos: {
    header: "",
    on_dark: "",
    hero: "",
    icon: "",
    favicon: "",
    email: "",
    share_image: "",
  },
  theme: { primary: "#1f5fbf", hero_background: "#f3f5f9" },
  contact: {
    email: "",
    order_email: "",
    phones: [],
    whatsapp: [],
    address_line: "",
    city: "",
    region: "",
    postal_code: "",
    country: "",
    hours: "",
    map_url: "",
    map_embed_url: "",
  },
  social: {
    facebook: "",
    instagram: "",
    tiktok: "",
    youtube: "",
    x: "",
    linkedin: "",
    pinterest: "",
  },
  header: { announcement: "", links: [] },
  home: {
    eyebrow: "",
    title: "",
    text: "",
    button_label: "Shop all products",
    button_href: "/store",
    hero_image: "",
    highlights: ["Secure checkout", "Fast delivery", "Easy returns", "Friendly support"],
    band_title: "",
    band_text: "",
    show_brands: true,
  },
  category_images: [],
  pages: {
    about_title: "About us",
    about_image: "",
    about_md:
      "Tell your customers who you are, what you sell and why they can trust you.\n\nYou can edit this text in the admin under Store Front Assets.",
    shipping_md:
      "Delivery options and prices for your address are shown at checkout before you place the order.\n\nWe will email you when your order is on its way.",
    returns_md:
      "If your order arrives damaged, incomplete or wrong, contact us with your order number and a photo of the problem.\n\nUnused items in their original packaging can usually be returned. Contact us before you send anything back, and we will tell you what to do next.\n\nApproved refunds are paid back using the original payment method.",
    terms_md:
      "By placing an order you agree to these terms. Prices, availability and delivery options are shown on the product pages and at checkout, and may change before an order is placed.\n\nReturns and refunds follow our return policy.",
    privacy_md:
      "We collect the details you give us at checkout and in your account (name, phone, email and delivery address) to process and deliver your order.\n\nWe use them only for orders, customer support, emails about your order and running the store. We do not sell personal data.\n\nCookies keep your cart and account session working. Our own site analytics keep an anonymous visitor ID in your browser to count visits and find errors.\n\nTo ask for a copy, a correction or the deletion of your data, contact us.",
    faqs: [],
  },
  checkout: {
    cash_on_delivery: true,
    bank_transfer: false,
    bank_name: "",
    account_title: "",
    account_number: "",
    iban: "",
    bank_instructions: "",
    bank_discount_percent: 0,
  },
  seo: { title: "", description: "" },
  footer: { note: "", credit_label: "", credit_url: "" },
  urdu: {
    tagline: "",
    announcement: "",
    home_title: "",
    home_text: "",
    about_md: "",
    shipping_md: "",
    returns_md: "",
    terms_md: "",
    privacy_md: "",
  },
}

export const SETTINGS_TEXT_MAX = 50_000
export const SETTINGS_LIST_MAX = 50

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const text = (value: unknown, fallback = ""): string =>
  typeof value === "string"
    ? value.replace(/\r\n/g, "\n").trim().slice(0, SETTINGS_TEXT_MAX)
    : fallback

/** Links and images: a full http(s) address, or a path on this site. */
export const isSafeUrl = (value: string): boolean =>
  /^https?:\/\/[^\s"'<>]+$/i.test(value) || /^\/(?!\/)[^\s"'<>\\]*$/.test(value)

export const isHexColour = (value: string): boolean => /^#[0-9a-f]{6}$/i.test(value)

export const isTimeZone = (value: string): boolean => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value })
    return Boolean(value)
  } catch {
    return false
  }
}

const URL_KEYS = new Set([
  "logos.header",
  "logos.on_dark",
  "logos.hero",
  "logos.icon",
  "logos.favicon",
  "logos.email",
  "logos.share_image",
  "contact.map_url",
  "contact.map_embed_url",
  "social.facebook",
  "social.instagram",
  "social.tiktok",
  "social.youtube",
  "social.x",
  "social.linkedin",
  "social.pinterest",
  "home.button_href",
  "home.hero_image",
  "pages.about_image",
  "footer.credit_url",
])

const objects = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord).slice(0, SETTINGS_LIST_MAX) : []

const lists: Record<string, (value: unknown) => unknown[]> = {
  "header.links": (value) =>
    objects(value)
      .map((row) => ({ label: text(row.label), href: text(row.href) }))
      .filter((row) => row.label && isSafeUrl(row.href)),
  "pages.faqs": (value) =>
    objects(value)
      .map((row) => ({
        question: text(row.question),
        answer: text(row.answer),
        question_ur: text(row.question_ur),
        answer_ur: text(row.answer_ur),
      }))
      .filter((row) => row.question && row.answer),
  category_images: (value) =>
    objects(value)
      .map((row) => ({ handle: text(row.handle), image: text(row.image) }))
      .filter((row) => row.handle && isSafeUrl(row.image)),
}

const textList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.map((item) => text(item)).filter(Boolean).slice(0, SETTINGS_LIST_MAX)
    : []

const cleanValue = (path: string, value: unknown, fallback: unknown): unknown => {
  if (value === undefined || value === null) {
    return fallback
  }
  if (lists[path]) {
    return lists[path](value)
  }
  if (Array.isArray(fallback)) {
    return textList(value)
  }
  if (typeof fallback === "boolean") {
    return typeof value === "boolean" ? value : fallback
  }
  if (typeof fallback === "number") {
    const number = Number(value)
    return Number.isFinite(number) ? Math.min(Math.max(number, 0), 90) : fallback
  }
  const clean = text(value, String(fallback ?? ""))
  if (path.startsWith("theme.")) {
    return isHexColour(clean) ? clean.toLowerCase() : fallback
  }
  if (path === "locale.timezone") {
    return isTimeZone(clean) ? clean : fallback
  }
  if (URL_KEYS.has(path)) {
    return !clean || isSafeUrl(clean) ? clean : fallback
  }
  return clean
}

/**
 * Turns whatever is stored (or posted) into complete, safe settings: missing
 * values get the default, unknown keys are dropped, unsafe links are refused.
 */
export function normalizeStorefrontSettings(
  input: unknown,
  defaults: StorefrontSettings = DEFAULT_STOREFRONT_SETTINGS
): StorefrontSettings {
  const source = isRecord(input) ? input : {}
  const result: Record<string, unknown> = {}
  for (const [section, fallback] of Object.entries(defaults)) {
    const value = source[section]
    if (!isRecord(fallback)) {
      result[section] = cleanValue(section, value, fallback)
      continue
    }
    const values = isRecord(value) ? value : {}
    result[section] = Object.fromEntries(
      Object.entries(fallback).map(([key, fieldFallback]) => [
        key,
        cleanValue(`${section}.${key}`, values[key], fieldFallback),
      ])
    )
  }
  return result as StorefrontSettings
}

/** Problems worth telling the person about, instead of silently dropping a value. */
export function storefrontSettingsProblems(input: unknown): string[] {
  const source = isRecord(input) ? input : {}
  const problems: string[] = []
  const read = (path: string) => {
    const [section, key] = path.split(".")
    const values = source[section]
    return isRecord(values) ? text(values[key]) : ""
  }
  if (isRecord(source.business) && !read("business.name")) {
    problems.push("Store name is required.")
  }
  for (const path of URL_KEYS) {
    const value = read(path)
    if (value && !isSafeUrl(value)) {
      problems.push(`${path}: enter a full link starting with https:// or a path starting with /.`)
    }
  }
  for (const key of ["primary", "hero_background"]) {
    const value = read(`theme.${key}`)
    if (value && !isHexColour(value)) {
      problems.push(`theme.${key}: enter a colour like #1f5fbf.`)
    }
  }
  const timezone = read("locale.timezone")
  if (timezone && !isTimeZone(timezone)) {
    problems.push("Time zone: enter a name like Europe/London.")
  }
  const checkout = isRecord(source.checkout) ? source.checkout : {}
  if (checkout.bank_transfer === true && !read("checkout.account_number") && !read("checkout.iban")) {
    problems.push("Bank transfer needs an account number or an IBAN.")
  }
  if (checkout.bank_transfer === false && checkout.cash_on_delivery === false) {
    problems.push("Turn on at least one payment method.")
  }
  return problems
}

/** One line, for emails, the footer and search engines. */
export const formatStoreAddress = (contact: StorefrontSettings["contact"]): string =>
  [contact.address_line, contact.city, contact.region, contact.postal_code, contact.country]
    .filter(Boolean)
    .join(", ")
