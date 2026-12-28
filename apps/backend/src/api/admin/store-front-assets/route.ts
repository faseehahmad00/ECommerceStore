import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  defaultStorefrontSettings,
  loadStoreProfile,
  storeCountry,
  storeCurrency,
  storefrontPage,
  storeLocale,
} from "../../../lib/store-profile"
import {
  normalizeStorefrontSettings,
  storefrontSettingsProblems,
} from "../../../modules/storefront-settings/config"
import { saveStorefrontSettingsWorkflow } from "../../../workflows/storefront-settings/save-storefront-settings"
import type { PostAdminStoreFrontAssets } from "./validators"

const context = () => ({
  storefront_url: storefrontPage(),
  country: storeCountry(),
  currency: storeCurrency(),
  number_locale: storeLocale(),
})

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json({ settings: await loadStoreProfile(req.scope), ...context() })
}

export async function POST(
  req: AuthenticatedMedusaRequest<PostAdminStoreFrontAssets>,
  res: MedusaResponse
) {
  const problems = storefrontSettingsProblems(req.validatedBody.settings)
  if (problems.length) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, problems.join(" "))
  }
  const { result } = await saveStorefrontSettingsWorkflow(req.scope).run({
    input: {
      settings: normalizeStorefrontSettings(
        req.validatedBody.settings,
        defaultStorefrontSettings()
      ),
    },
  })
  res.json({ settings: result, ...context() })
}
