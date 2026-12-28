import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { changeCustomerPassword } from "../../../../../workflows/customer/change-customer-password"
import type { PostStoreCustomerPasswordType } from "./validators"

export const POST = async (
  req: AuthenticatedMedusaRequest<PostStoreCustomerPasswordType>,
  res: MedusaResponse
) => {
  await changeCustomerPassword(req.scope, {
    customer_id: req.auth_context.actor_id,
    old_password: req.validatedBody.old_password,
    password: req.validatedBody.password,
  })
  res.json({ success: true })
}
