/**
 * Plain-text handling of product descriptions (no JSX, so it is unit-testable
 * under plain Node).
 *
 * Descriptions are paragraphs separated by blank lines. A short first line
 * without closing punctuation, followed by more lines, is shown as a heading:
 *
 *   Enamel mug for camping.
 *
 *   Materials and care
 *   Steel with an enamel coating. Dishwasher safe.
 */

const HEADING_MAX = 60

export type DescriptionBlock = {
  heading?: string
  lines: string[]
}

const norm = (value: string) => value.replace(/\s+/g, " ").trim().toLowerCase()

const looksLikeHeading = (line: string) =>
  line.length <= HEADING_MAX && !/[.!?,;:۔،؟]$/.test(line) && !/^([•*·-]|\d+[.)])\s*/.test(line)

/** Paragraphs of the description. A first line that repeats the title is dropped. */
export function descriptionBlocks(
  description: string | null | undefined,
  { title }: { title?: string | null } = {}
): DescriptionBlock[] {
  const raw = (description || "").replace(/\r\n?/g, "\n").trim()
  if (!raw) return []
  return raw.split(/\n[ \t]*\n/).flatMap((paragraph, index) => {
    let lines = paragraph
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
    if (index === 0 && title && lines.length && norm(lines[0]) === norm(title)) {
      lines = lines.slice(1)
    }
    if (!lines.length) return []
    const isPlain = lines.length < 2 || !looksLikeHeading(lines[0])
    return [isPlain ? { lines } : { heading: lines[0], lines: lines.slice(1) }]
  })
}

/** The description as plain text, without a repeated title. */
export function plainDescription(
  description: string | null | undefined,
  options: { title?: string | null } = {}
): string {
  return descriptionBlocks(description, options)
    .map((block) => [block.heading, ...block.lines].filter(Boolean).join("\n"))
    .join("\n\n")
}

const summarySource = (description: string | null | undefined, fallback: string) =>
  (
    descriptionBlocks(description)
      .map((block) => block.lines.join(" "))
      .join(" ") || fallback
  )
    .replace(/\s+/g, " ")
    .trim()

/** Text for search snippets, cut at a word. */
export function trimMetaDescription(
  description: string | null | undefined,
  fallback: string,
  max = 155
): string {
  const source = summarySource(description, fallback)
  if (source.length <= max) return source
  const cut = source.slice(0, max - 1)
  const space = cut.lastIndexOf(" ")
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:–-]+$/, "")}…`
}

/** First two sentences for JSON-LD, with no mid-word ellipsis. */
export function firstTwoSentences(
  description: string | null | undefined,
  fallback: string
): string {
  const source = summarySource(description, fallback)
  if (!source) return fallback
  const parts = source.match(/[^.!?۔]+[.!?۔]+|[^.!?۔]+$/g) || [source]
  return parts.slice(0, 2).join(" ").replace(/\s+/g, " ").trim()
}
