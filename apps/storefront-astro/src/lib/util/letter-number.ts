/**
 * Product codes like A112 / A-112 / A 112
 * should match regardless of space or hyphen between letters and digits.
 * Keep in sync with apps/backend/src/search/helpers/letter-number.ts.
 */

const LETTER_NUMBER_SOURCE = String.raw`\b([A-Za-z]{1,8})[\s\-]*(\d{1,5}[A-Za-z]?)\b`

function letterNumberRe() {
  return new RegExp(LETTER_NUMBER_SOURCE, "g")
}

export function compactLetterNumbers(text: string): string {
  return text.replace(letterNumberRe(), (_, letters: string, digits: string) => {
    return `${letters}${digits}`
  })
}

export function spacedLetterNumbers(text: string): string {
  return text.replace(
    /\b([A-Za-z]{1,8})-?(\d{1,5}[A-Za-z]?)\b/g,
    (_, letters: string, digits: string) => `${letters} ${digits}`
  )
}

export function hyphenLetterNumbers(text: string): string {
  return text.replace(
    /\b([A-Za-z]{1,8})[\s\-]?(\d{1,5}[A-Za-z]?)\b/g,
    (_, letters: string, digits: string) => `${letters}-${digits}`
  )
}

export function getLetterNumberFallbackQueries(query: string): string[] {
  const trimmed = query.trim()
  if (!trimmed) {
    return []
  }
  const out = new Set<string>()
  for (const variant of [
    compactLetterNumbers(trimmed),
    spacedLetterNumbers(trimmed),
    hyphenLetterNumbers(trimmed),
  ]) {
    if (variant && variant.toLowerCase() !== trimmed.toLowerCase()) {
      out.add(variant)
    }
  }
  return [...out]
}
