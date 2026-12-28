import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"

/**
 * Staff registration is invite-only in production.
 * Set ALLOW_ADMIN_REGISTER=true to temporarily re-enable (local only).
 */
export async function blockAdminRegister(
  _req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (process.env.ALLOW_ADMIN_REGISTER === "true") {
    next()
    return
  }
  res.status(403).json({
    message: "Admin registration is disabled. Use an invite link.",
  })
}
