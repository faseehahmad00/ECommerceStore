export const MIN_PASSWORD_LENGTH = 8

/** Common passwords rejected in addition to the length rule (N-4). */
const DENYLIST = new Set(
  [
    "password",
    "password1",
    "password123",
    "12345678",
    "123456789",
    "qwerty123",
    "qwertyui",
    "letmein1",
    "welcome1",
    "admin123",
    "iloveyou",
    "abc12345",
    "11111111",
    "00000000",
  ].map((p) => p.toLowerCase())
)

export function isPasswordPolicySatisfied(
  password: unknown
): password is string {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return false
  }
  if (DENYLIST.has(password.toLowerCase())) {
    return false
  }
  return true
}

export const PASSWORD_POLICY_MESSAGE = `Password must be at least ${MIN_PASSWORD_LENGTH} characters and not a common password.`
