/**
 * Shared ORDER_CONFIRM_SECRET validation for mint/verify.
 * Keep rules identical to scripts/shared-secret-rules.js (Next cannot
 * dynamically require that file under Turbopack).
 */
export function resolveOrderConfirmSecret(raw: string | undefined): string {
  const secret = raw?.trim() || ""
  if (!secret) {
    throw new Error("ORDER_CONFIRM_SECRET is empty.")
  }
  const lower = secret.toLowerCase()
  if (lower.startsWith("change-me") || lower.startsWith("replace-with")) {
    throw new Error(
      "ORDER_CONFIRM_SECRET must be a real secret (not a placeholder)."
    )
  }
  if (secret.length < 32) {
    throw new Error("ORDER_CONFIRM_SECRET must be at least 32 characters.")
  }
  return secret
}
