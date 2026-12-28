import { getLetterNumberFallbackQueries } from "@lib/util/letter-number"

/**
 * Other words your customers use for the same thing. When a search finds
 * nothing, it is tried again with these. Example: { hoodie: ["sweatshirt"] }.
 */
const SYNONYMS: Record<string, string[]> = {}

/** Keeps the typed query as it is, without spaces around it. */
export function canonicalizeSearchQuery(query: string): string {
  return query.trim()
}

/** Queries to try when the typed one finds nothing, best first. */
export function getSynonymFallbackQueries(query: string): string[] {
  const trimmed = query.trim()
  if (!trimmed) {
    return []
  }
  const tokens = trimmed.split(/[\s,/]+/).filter(Boolean)
  // "A12" also finds "A-12" and "A 12".
  const results = new Set<string>(getLetterNumberFallbackQueries(trimmed))
  tokens.forEach((token, index) => {
    for (const alias of SYNONYMS[token.toLowerCase()] ?? []) {
      results.add([...tokens.slice(0, index), alias, ...tokens.slice(index + 1)].join(" "))
    }
  })
  results.delete(trimmed)
  return [...results]
}
