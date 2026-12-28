import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { loadStoreProfile, storeCountry, storeCurrency } from "../../lib/store-profile"

/**
 * Everything the storefront needs to start: the settings from Store Front
 * Assets, the countries it sells to and the publishable API key. Publishable
 * keys are public by design (every browser sends them), so nobody has to copy
 * one into a settings file. The route is outside /store because /store needs
 * that key already.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const [settings, { data: keys }, { data: regions }] = await Promise.all([
    loadStoreProfile(req.scope),
    query.graph({
      entity: "api_key",
      fields: ["token", "revoked_at", "created_at"],
      filters: { type: "publishable" },
    }),
    query.graph({
      entity: "region",
      fields: ["id", "currency_code", "countries.iso_2"],
    }),
  ])

  const key = keys
    .filter((entry) => !entry.revoked_at)
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))[0]
  const countries = regions.flatMap((region) =>
    (region.countries ?? []).flatMap((country) =>
      country?.iso_2
        ? [{ code: country.iso_2.toLowerCase(), currency: region.currency_code }]
        : []
    )
  )
  const wanted = storeCountry()
  const main = countries.find((country) => country.code === wanted) ?? countries[0]
  // The order email address is for staff only.
  const { order_email: _hidden, ...contact } = settings.contact

  res.setHeader("Cache-Control", "no-store")
  res.json({
    settings: { ...settings, contact: { ...contact, order_email: "" } },
    publishable_key: key?.token ?? null,
    country: main?.code ?? wanted,
    currency: main?.currency ?? storeCurrency(),
    countries: countries.map((country) => country.code),
  })
}
