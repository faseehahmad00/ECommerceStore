import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { postexCities } from "../../../../lib/postex-cities"

/** The city list for checkout. When it is empty, customers type their city. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json({ cities: await postexCities(req.scope) })
}
