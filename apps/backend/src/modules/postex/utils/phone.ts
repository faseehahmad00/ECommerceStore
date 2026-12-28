/**
 * PostEx create-order expects customerPhone as 03xxxxxxxxx.
 */
export function toPostexPhone(input: string | null | undefined): string | null {
  if (!input?.trim()) {
    return null
  }
  const digits = input.replace(/[\s-]/g, "")
  if (/^03\d{9}$/.test(digits)) {
    return digits
  }
  if (/^\+923\d{9}$/.test(digits)) {
    return `0${digits.slice(3)}`
  }
  if (/^923\d{9}$/.test(digits)) {
    return `0${digits.slice(2)}`
  }
  if (/^\+03\d{9}$/.test(digits)) {
    return digits.slice(1)
  }
  return null
}
