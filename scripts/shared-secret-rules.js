/** Rules for ORDER_CONFIRM_SECRET and REVALIDATE_SECRET. Returns a problem or null. */
function validateSharedSecret(name, raw) {
  const value = (raw || "").trim()
  if (!value) {
    return `${name} is empty. Run ./setup.sh, or set it in .env.`
  }
  if (/^(change-me|replace-with)/i.test(value)) {
    return `${name} must be a real secret (not a placeholder).`
  }
  if (value.length < 32) {
    return `${name} must be at least 32 characters.`
  }
  return null
}

module.exports = { validateSharedSecret }
