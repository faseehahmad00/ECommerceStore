import { localizedPath, LOCALE_BCP47, siteLocales, type SiteLocale } from "@lib/router/locale"
import {
  bankTransferEnabled,
  cashOnDeliveryEnabled,
} from "@lib/util/bank-transfer"
import {
  socialProfiles,
  storeConfig,
  storeDescription,
  storeIcon,
  storeLegalName,
  storeLogo,
  storeName,
  storeSettings,
  storeShareImage,
} from "@lib/store-config"
import { getBaseURL } from "@lib/util/env"

const origin = () => getBaseURL()
const absolute = (url: string) => (/^https?:/.test(url) ? url : `${origin()}${url}`)

export const ORG_ID = () => `${origin()}/#organization`
export const STORE_ID = () => `${origin()}/#store`
export const WEBSITE_ID = () => `${origin()}/#website`

/** Drops empty values, so search engines only get what the shop filled in. */
const compact = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(
    Object.entries(value).filter(
      ([, entry]) =>
        entry !== undefined &&
        entry !== null &&
        entry !== "" &&
        !(Array.isArray(entry) && entry.length === 0)
    )
  )

export function organizationSchema() {
  const { contact, business } = storeSettings()
  const phone = contact.phones[0]
  return compact({
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID(),
    name: storeName(),
    legalName: storeLegalName(),
    url: `${origin()}${localizedPath("/")}`,
    logo: absolute(storeLogo("header") || storeIcon()),
    image: absolute(storeShareImage()),
    email: contact.email,
    telephone: phone,
    foundingDate: business.founded_year,
    sameAs: socialProfiles(),
    contactPoint: phone
      ? [
          {
            "@type": "ContactPoint",
            telephone: phone,
            contactType: "customer service",
            areaServed: storeConfig().countries.map((code) => code.toUpperCase()),
            availableLanguage: siteLocales(),
          },
        ]
      : undefined,
  })
}

/** The physical shop. Null when no street address was entered. */
export function localBusinessSchema(returnPolicies?: unknown[]) {
  const { contact, business } = storeSettings()
  if (!contact.address_line) return null
  const { currency, country } = storeConfig()
  return compact({
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": STORE_ID(),
    name: storeName(),
    parentOrganization: { "@id": ORG_ID() },
    url: `${origin()}${localizedPath("/")}`,
    image: absolute(storeShareImage()),
    logo: absolute(storeLogo("header") || storeIcon()),
    description: storeDescription(),
    telephone: contact.phones,
    email: contact.email,
    foundingDate: business.founded_year,
    address: compact({
      "@type": "PostalAddress",
      streetAddress: contact.address_line,
      addressLocality: contact.city,
      addressRegion: contact.region,
      postalCode: contact.postal_code,
      addressCountry: contact.country || country.toUpperCase(),
    }),
    hasMap: contact.map_url,
    currenciesAccepted: currency.toUpperCase(),
    paymentAccepted: [
      cashOnDeliveryEnabled() && "Cash",
      bankTransferEnabled() && "Bank transfer",
    ]
      .filter(Boolean)
      .join(", "),
    sameAs: socialProfiles(),
    hasMerchantReturnPolicy: returnPolicies,
  })
}

export function websiteSchema(locale: SiteLocale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID(),
    name: storeName(),
    url: `${origin()}${localizedPath("/", locale)}`,
    inLanguage: siteLocales().map((code) => LOCALE_BCP47[code]),
    publisher: { "@id": ORG_ID() },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${origin()}${localizedPath("/store", locale)}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  }
}

export type Crumb = { name: string; path: string }

export function breadcrumbSchema(crumbs: Crumb[], locale: SiteLocale) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${origin()}${localizedPath(crumb.path, locale)}`,
    })),
  }
}

export function itemListSchema(
  name: string,
  items: { name: string; path: string; image?: string | null }[],
  locale: SiteLocale
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${origin()}${localizedPath(item.path, locale)}`,
      name: item.name,
    })),
  }
}
