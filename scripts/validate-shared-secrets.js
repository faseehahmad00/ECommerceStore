/**
 * Shared secret gate used by the Docker backend entrypoint and medusa-config.
 */
const { validateSharedSecret } = require("./shared-secret-rules")

const checks = [
  ["ORDER_CONFIRM_SECRET", process.env.ORDER_CONFIRM_SECRET],
  ["REVALIDATE_SECRET", process.env.REVALIDATE_SECRET],
]

for (const [name, raw] of checks) {
  const error = validateSharedSecret(name, raw)
  if (error) {
    console.error(error)
    process.exit(1)
  }
}
