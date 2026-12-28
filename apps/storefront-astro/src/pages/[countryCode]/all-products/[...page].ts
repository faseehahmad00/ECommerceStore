import { storeCountry } from "@lib/store-config"
import type { APIRoute } from "astro"

/** The old crawl directory is replaced by real pagination on /store. */
export const GET: APIRoute = ({ params, locals, redirect }) => {
  const country = params.countryCode ?? storeCountry()
  const prefix = locals.locale === "ur" ? `/${country}/ur` : `/${country}`
  return redirect(`${prefix}/store`, 301)
}
