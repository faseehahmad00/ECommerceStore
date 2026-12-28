/**
 * Model codes such as L112 / L-112 / L 112 match whether or not a space or
 * hyphen stands between the letters and the digits.
 */

const LETTER_NUMBER_SOURCE = String.raw`\b([A-Za-z]{1,8})[\s\-]*(\d{1,5}[A-Za-z]?)\b`

function letterNumberRe() {
  return new RegExp(LETTER_NUMBER_SOURCE, "g")
}

/** Compact form: "L 112" / "L-112" → "L112". */
export function compactLetterNumbers(text: string): string {
  return text.replace(letterNumberRe(), (_, letters: string, digits: string) => {
    return `${letters}${digits}`
  })
}

/** Space form: "L112" / "L-112" → "L 112". */
export function spacedLetterNumbers(text: string): string {
  return text.replace(
    /\b([A-Za-z]{1,8})-?(\d{1,5}[A-Za-z]?)\b/g,
    (_, letters: string, digits: string) => `${letters} ${digits}`
  )
}

/** Hyphen form: "L112" / "L 112" → "L-112". */
export function hyphenLetterNumbers(text: string): string {
  return text.replace(
    /\b([A-Za-z]{1,8})[\s\-]?(\d{1,5}[A-Za-z]?)\b/g,
    (_, letters: string, digits: string) => `${letters}-${digits}`
  )
}

/**
 * Searchable blob: original title plus compact / spaced / hyphen variants so
 * Postgres full-text matches any of those query shapes.
 */
export function letterNumberSearchBlob(title: string | null | undefined): string {
  const base = (title ?? "").trim()
  if (!base) {
    return ""
  }
  const forms = new Set<string>([base])
  const compact = compactLetterNumbers(base)
  const spaced = spacedLetterNumbers(base)
  const hyphen = hyphenLetterNumbers(base)
  forms.add(compact)
  forms.add(spaced)
  forms.add(hyphen)
  // Also emit each matched code's three shapes in isolation.
  for (const match of base.matchAll(letterNumberRe())) {
    const letters = match[1]
    const digits = match[2]
    forms.add(`${letters}${digits}`)
    forms.add(`${letters} ${digits}`)
    forms.add(`${letters}-${digits}`)
  }
  return [...forms].filter(Boolean).join(" ")
}

/** Alternate full-query strings for zero-hit fallback. */
export function getLetterNumberFallbackQueries(query: string): string[] {
  const trimmed = query.trim()
  if (!trimmed) {
    return []
  }
  const out = new Set<string>()
  const compact = compactLetterNumbers(trimmed)
  const spaced = spacedLetterNumbers(trimmed)
  const hyphen = hyphenLetterNumbers(trimmed)
  for (const variant of [compact, spaced, hyphen]) {
    if (variant && variant.toLowerCase() !== trimmed.toLowerCase()) {
      out.add(variant)
    }
  }
  return [...out]
}
