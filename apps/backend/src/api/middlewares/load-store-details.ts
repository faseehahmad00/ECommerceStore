import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { loadStoreProfile } from "../../lib/store-profile"

/** Reports, dates and prices in the admin follow the store's own settings. */
export async function loadStoreDetails(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  await loadStoreProfile(req.scope)
  next()
}
