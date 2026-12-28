export type Language = "en" | "ur"

export type TemplateValues = { [name: string]: string | boolean | TemplateValues[] }

export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

const NUMBER = /\d+(?:[.,]\d+)*%?/g
const latin = (text: string) => `<span class="n" dir="ltr">${text}</span>`

// One word or number, 2,000 included.
const LATIN_WORD = "[A-Za-z0-9](?:[\\w.\\u2011-]|,(?=\\d{3}(?!\\d)))*"
const LATIN_RUN = `${LATIN_WORD}(?:(?:,? |[ \\u00a0]?[/+–] ?)${LATIN_WORD})*%?`
// An entity such as &#38;, a short Latin run with its brackets, or any run.
const RUNS = new RegExp(`(&#\\d+;)|\\((?=[^()]{1,28}\\))${LATIN_RUN}\\)|${LATIN_RUN}`, "g")

/**
 * Numbers and Latin words inside Urdu text keep the Latin font and direction.
 * Latin words that follow each other stay together, so they read in order, and
 * short ones in brackets stay on one line.
 */
export const wrapNumbers = (html: string) =>
  html
    .replace(RUNS, (match, entity) => {
      if (entity) {
        return match
      }
      if (!/[A-Za-z]/.test(match)) {
        return match.replace(NUMBER, latin)
      }
      return match.startsWith("(")
        ? `<span class="n" dir="ltr" style="white-space:nowrap">${match}</span>`
        : latin(match)
    })
    // The Urdu font has no width for a no-break space.
    .replace(/\u00a0\//g, '<span style="white-space:nowrap"> /</span>')

/** Values the designs already set in Latin text. */
const PLAIN = new Set(["amount", "price", "currency", "site", "store_phone", "offer", "code", "end_day", "end_year"])

/** Repeats the parts that stand for a list, and keeps or drops the other parts. */
function fillSections(
  text: string,
  values: TemplateValues,
  fill: (text: string, values: TemplateValues) => string
): string {
  const lists = Object.keys(values).filter((name) => Array.isArray(values[name]))
  let out = text
  for (const name of lists) {
    const { [name]: items, ...rest } = values
    out = out.replace(
      new RegExp(`\\{\\{#\\s*${name}\\s*\\}\\}([\\s\\S]*?)\\{\\{/\\s*${name}\\s*\\}\\}`, "g"),
      (_, body) =>
        (items as TemplateValues[]).map((item) => fill(body, { ...rest, ...item })).join("")
    )
  }
  const section = /\{\{([#^])\s*([\w-]+)\s*\}\}((?:(?!\{\{[#^])[\s\S])*?)\{\{\/\s*\2\s*\}\}/g
  // Innermost sections first, so they can be nested.
  for (let previous = ""; previous !== out; ) {
    previous = out
    out = out.replace(section, (_, mark, name, body) =>
      Boolean(values[name]) === (mark === "#") ? body : ""
    )
  }
  return out
}

/**
 * Fills a template:
 *   {{name}}                 the value, safe to show as text
 *   {{{name}}}               the value as HTML
 *   {{#name}}...{{/name}}    kept only when the value is there, or repeated for
 *                            each item when the value is a list
 *   {{^name}}...{{/name}}    kept only when it is not
 * `{{image.name}}` is left for the renderer, which holds the pictures.
 */
export function fillTemplate(html: string, values: TemplateValues, language: Language): string {
  return fillSections(html, values, (part, own) => fillTemplate(part, own, language))
    .replace(/\{\{\{\s*([\w-]+)\s*\}\}\}/g, (_, name) => String(values[name] ?? ""))
    .replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, name, at: number, whole: string) => {
      const value = escapeHtml(String(values[name] ?? ""))
      const inTag = whole.lastIndexOf("<", at) > whole.lastIndexOf(">", at)
      return language === "ur" && !inTag && !PLAIN.has(name) ? wrapNumbers(value) : value
    })
}

/** Fills plain text, such as a caption, with the same fields and sections. */
export function fillCaption(text: string, values: TemplateValues): string {
  return fillSections(text, values, fillCaption)
    .replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, name) => String(values[name] ?? ""))
    .replace(/\u200b/g, "")
    .replace(/\u2011/g, "-")
    .replace(/\u00a0/g, " ")
}

/** Placeholder names a template uses, sections included. */
export function placeholdersIn(html: string): string[] {
  return [
    ...new Set([...html.matchAll(/\{\{\{?\s*[#^/]?\s*([\w-]+(?:\.[\w-]+)?)\s*\}?\}\}/g)].map((m) => m[1])),
  ]
}

/** Problems worth telling the person who edits a template. */
export function checkTemplate(html: string, known: string[]): string[] {
  const problems: string[] = []
  const open: string[] = []
  for (const [, mark, name] of html.matchAll(/\{\{([#^/])\s*([\w-]+)\s*\}\}/g)) {
    if (mark !== "/") {
      open.push(name)
    } else if (open.pop() !== name) {
      problems.push(`{{/${name}}} has no matching {{#${name}}}`)
      return problems
    }
  }
  for (const name of open) {
    problems.push(`{{#${name}}} is never closed with {{/${name}}}`)
  }
  for (const name of placeholdersIn(html)) {
    if (!known.includes(name)) {
      problems.push(`{{${name}}} is not a known field, so it stays empty`)
    }
  }
  return problems
}

/** Names of the pictures a template's code places, as in `{{image.name}}`. */
export const imagesIn = (code: string): string[] => [
  ...new Set([...code.matchAll(/\{\{\s*image\.([\w-]+)\s*\}\}/g)].map((m) => m[1])),
]

/** A short name for an uploaded file that is not taken yet: "My Logo.png" is "my-logo". */
export function imageName(file: string, taken: string[]): string {
  const base =
    file
      .replace(/\.[^.]*$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 40)
      .replace(/^-|-$/g, "") || "picture"
  let name = base
  for (let i = 2; taken.includes(name); i++) {
    name = `${base}-${i}`
  }
  return name
}
