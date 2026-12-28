import { localizedPath, LOCALE_BCP47 } from "@lib/router/locale"
import {
  readablePrimary,
  storeDescription,
  storeIcon,
  storeName,
  storeSettings,
  storeShortName,
} from "@lib/store-config"
import type { APIRoute } from "astro"

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: storeName(),
      short_name: storeShortName(),
      description: storeDescription(),
      start_url: localizedPath("/"),
      scope: "/",
      display: "standalone",
      lang: LOCALE_BCP47.en,
      background_color: "#ffffff",
      theme_color: readablePrimary(storeSettings().theme.primary),
      icons: [{ src: storeIcon(), sizes: "any" }],
    }),
    {
      headers: {
        "content-type": "application/manifest+json",
        "cache-control": "public, max-age=3600",
      },
    }
  )
