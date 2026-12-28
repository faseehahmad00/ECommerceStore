import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import {
  isPasswordPolicySatisfied,
  PASSWORD_POLICY_MESSAGE,
} from "../../lib/password-policy"

export async function enforcePasswordPolicy(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const body = (req.body || {}) as { password?: unknown }
  if (!isPasswordPolicySatisfied(body.password)) {
    res.status(400).json({ message: PASSWORD_POLICY_MESSAGE })
    return
  }
  next()
}
