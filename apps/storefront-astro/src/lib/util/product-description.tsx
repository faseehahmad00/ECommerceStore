import React from "react"

import { descriptionBlocks } from "./product-description-text"

export {
  descriptionBlocks,
  firstTwoSentences,
  plainDescription,
  trimMetaDescription,
} from "./product-description-text"

// A left-to-right run: Latin words, digits and the punctuation inside them
// ("120 ml", "30 x 40 cm", "+1-555-010-0199", "13 Main Street", "10:00 AM – 8:00 PM").
const LTR_TOKEN = String.raw`[+(]?[A-Za-z0-9\u00C0-\u024F][A-Za-z0-9\u00C0-\u024F.,:;'’&/@_%+\-–()\[\]]*`
const LTR_RUN = new RegExp(`${LTR_TOKEN}(?:[ \\t]+(?:[–&/-][ \\t]+)?${LTR_TOKEN})*`, "g")

const count = (text: string, char: string) => text.split(char).length - 1

/** Trim punctuation that belongs to the surrounding Urdu sentence, not the run. */
function trimRun(run: string): [string, string, string] {
  let lead = ""
  let core = run
  let tail = ""
  while (core.startsWith("(") && count(core, "(") > count(core, ")")) {
    lead += "("
    core = core.slice(1)
  }
  for (;;) {
    const last = core.slice(-1)
    if (/[.,:;'’&/\-–(\[]/.test(last) && core.length > 1) {
      tail = last + tail
      core = core.slice(0, -1)
    } else if (last === ")" && count(core, ")") > count(core, "(")) {
      tail = last + tail
      core = core.slice(0, -1)
    } else if (last === "]" && count(core, "]") > count(core, "[")) {
      tail = last + tail
      core = core.slice(0, -1)
    } else {
      break
    }
  }
  return [lead, core, tail]
}

/**
 * Wraps left-to-right runs inside right-to-left (Urdu) text in <bdi dir="ltr">,
 * so numbers, units, phone numbers and Latin names keep their order.
 */
export function isolateLtrRuns(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  let last = 0
  let key = 0
  for (const match of text.matchAll(LTR_RUN)) {
    const start = match.index ?? 0
    const [lead, core, tail] = trimRun(match[0])
    if (!core) continue
    out.push(text.slice(last, start) + lead)
    out.push(
      <bdi key={`ltr-${key++}`} dir="ltr">
        {core}
      </bdi>
    )
    out.push(tail)
    last = start + match[0].length
  }
  out.push(text.slice(last))
  return out.filter((part) => part !== "")
}

/**
 * Renders product copy: section headings, bullets and paragraphs, with the
 * store boilerplate (store blurb, contact block) left out.
 */
export function ProductDescription({
  description,
  className,
  isolateLtr = false,
  title,
}: {
  description: string
  className?: string
  /** Right-to-left (Urdu) text: keep embedded Latin runs left-to-right. */
  isolateLtr?: boolean
  /** The product title, so a first line repeating it is not shown twice. */
  title?: string | null
}) {
  const inline = (text: string): React.ReactNode =>
    isolateLtr ? isolateLtrRuns(text) : text
  const sections = descriptionBlocks(description, { title })
  if (!sections.length) {
    return null
  }

  const blocks: React.ReactNode[] = []
  let key = 0

  for (const section of sections) {
    if (section.heading) {
      // The product page already has the H1, so sections are H2.
      blocks.push(
        <h2 key={`h-${key++}`} className="mt-5 mb-1 text-sm font-semibold text-grey-90">
          {inline(section.heading)}
        </h2>
      )
    }
    let listItems: string[] = []
    const flushList = () => {
      if (!listItems.length) return
      blocks.push(
        <ul key={`ul-${key++}`} className="my-2 list-disc space-y-1 ps-5">
          {listItems.map((item, index) => (
            <li key={index}>{inline(item)}</li>
          ))}
        </ul>
      )
      listItems = []
    }
    for (const line of section.lines) {
      const heading = line.match(/^(#{1,3})\s+(.+)$/)
      if (heading) {
        flushList()
        const Tag = (`h${Math.min(heading[1].length + 1, 3)}` as unknown) as "h2" | "h3"
        blocks.push(
          <Tag key={`h-${key++}`} className="mt-4 text-sm font-semibold text-grey-90">
            {inline(heading[2])}
          </Tag>
        )
        continue
      }
      const bullet = line.match(/^[-*•]\s+(.+)$/)
      if (bullet) {
        listItems.push(bullet[1])
        continue
      }
      flushList()
      blocks.push(
        <p key={`p-${key++}`} className="my-2 leading-6">
          {inline(line)}
        </p>
      )
    }
    flushList()
  }

  return <div className={className}>{blocks}</div>
}
