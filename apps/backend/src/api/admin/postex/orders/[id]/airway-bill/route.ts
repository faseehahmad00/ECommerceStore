import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { POSTEX_MODULE } from "../../../../../../modules/postex"
import type PostexModuleService from "../../../../../../modules/postex/service"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const postex: PostexModuleService = req.scope.resolve(POSTEX_MODULE)
  const shipment = await postex.getActiveShipmentForOrder(req.params.id)
  if (!shipment) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No active PostEx shipment to print an airway bill for"
    )
  }

  const pdf = await postex.getRemoteAirwayBill([shipment.tracking_number])
  const filename = `airway-bill-${shipment.tracking_number}.pdf`

  res.setHeader("Content-Type", "application/pdf")
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`)
  res.status(200).send(pdf)
}
