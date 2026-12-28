import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { normalizePromoCode } from "../../lib/bank-transfer"

/**
 * Store promotion codes in uppercase so checkout matching does not depend
 * on how the code was typed in admin.
 */
export async function uppercasePromotionCode(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const body = req.body as { code?: unknown } | null | undefined
  if (body && typeof body.code === "string") {
    body.code = normalizePromoCode(body.code)
  }
  next()
}
