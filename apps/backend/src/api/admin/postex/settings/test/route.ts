import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { POSTEX_MODULE } from "../../../../../modules/postex"
import type PostexModuleService from "../../../../../modules/postex/service"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)
  try {
    const result = await postex.testConnection()
    res.json(result)
  } catch (error) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      error instanceof Error ? error.message : "PostEx connection test failed"
    )
  }
}
