export const MIN_PASSWORD_LENGTH = 8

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

export function assertPasswordPolicy(password: string): string | null {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (DENYLIST.has(password.toLowerCase())) {
    return "Choose a stronger password — that one is too common."
  }
  return null
}
