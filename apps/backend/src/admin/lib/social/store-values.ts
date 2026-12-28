import { formatStoreAddress } from "../../../modules/storefront-settings/config"
import { storeContext } from "../store-context"
import type { Language, TemplateValues } from "./fill-template"

/** Fields about the store, which every template and caption can use. */
export function storeValues(language: Language): TemplateValues {
  const { settings, storefront_url } = storeContext()
  const { business, contact, checkout, urdu } = settings
  const site = storefront_url
    ? new URL(storefront_url).host.replace(/^www\./, "")
    : "example.com"
  const tagline = (language === "ur" && urdu.tagline) || business.tagline
  const phone = contact.whatsapp[0] ?? contact.phones[0] ?? ""
  return {
    store_name: business.name,
    site,
    site_url: storefront_url || "https://example.com",
    tagline,
    footer_line: tagline || business.name,
    store_address: formatStoreAddress(contact),
    store_phone: phone,
    cod: checkout.cash_on_delivery,
  }
}
