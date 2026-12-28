import type { AuthenticationInput } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { isPasswordPolicySatisfied, PASSWORD_POLICY_MESSAGE } from "../../lib/password-policy"

type ChangePasswordInput = {
  customer_id: string
  old_password: string
  password: string
}

type ContainerLike = { resolve: (key: string) => any }

/**
 * Medusa's /auth/customer/emailpass/update only takes a reset-password token,
 * so a signed-in customer could not change their password. This checks the
 * current password, then sets the new one on the emailpass identity.
 *
 * Deliberately a plain function, not a workflow: workflow input and
 * compensation data are checkpointed (in Redis in production), which would
 * store both passwords in plaintext.
 */
export async function changeCustomerPassword(
  container: ContainerLike,
  input: ChangePasswordInput
): Promise<void> {
  if (!isPasswordPolicySatisfied(input.password)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, PASSWORD_POLICY_MESSAGE)
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "has_account"],
    filters: { id: input.customer_id },
  })
  const email = data[0]?.email
  if (!email || !data[0]?.has_account) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This account has no password to change.")
  }
  const auth = container.resolve(Modules.AUTH)
  const verified = await auth.authenticate("emailpass", {
    body: { email, password: input.old_password },
  } as AuthenticationInput)
  if (!verified.success) {
    throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Current password is incorrect.")
  }
  const updated = await auth.updateProvider("emailpass", {
    entity_id: email,
    password: input.password,
  })
  if (!updated.success) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      updated.error || "Could not update password."
    )
  }
}
