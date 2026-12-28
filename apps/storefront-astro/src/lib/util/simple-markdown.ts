function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function renderInline(text: string): string {
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  let last = 0
  let match: RegExpExecArray | null
  let out = ""

  while ((match = pattern.exec(text))) {
    if (match.index > last) {
      out += escapeHtml(text.slice(last, match.index))
    }
    const token = match[0]
    if (token.startsWith("**")) {
      out += `<strong>${escapeHtml(token.slice(2, -2))}</strong>`
    } else if (token.startsWith("*")) {
      out += `<em>${escapeHtml(token.slice(1, -1))}</em>`
    } else if (token.startsWith("`")) {
      out += `<code>${escapeHtml(token.slice(1, -1))}</code>`
    } else {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (link) {
        const href = link[2].trim()
        const safe =
          href.startsWith("http://") ||
          href.startsWith("https://") ||
          href.startsWith("mailto:") ||
          href.startsWith("/")
            ? href
            : "#"
        const rel = safe.startsWith("http")
          ? ' rel="noopener noreferrer" target="_blank"'
          : ""
        out += `<a href="${escapeHtml(safe)}"${rel}>${escapeHtml(link[1])}</a>`
      }
    }
    last = match.index + token.length
  }

  if (last < text.length) {
    out += escapeHtml(text.slice(last))
  }
  return out
}

/**
 * Minimal Markdown → HTML for policy pages. Escapes raw HTML.
 */
export function renderSimpleMarkdown(source: string): string {
  const lines = source.replace(/\r\n/g, "\n").split("\n")
  const blocks: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i += 1
      continue
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      const level = heading[1].length + 1
      blocks.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`)
      i += 1
      continue
    }

    if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      const ordered = /^\d+\.\s+/.test(line)
      const items: string[] = []
      while (i < lines.length) {
        const item = lines[i]
        const bullet = item.match(/^[-*]\s+(.+)$/)
        const number = item.match(/^\d+\.\s+(.+)$/)
        if (ordered ? !number : !bullet) {
          break
        }
        items.push(
          `<li>${renderInline((ordered ? number![1] : bullet![1]).trim())}</li>`
        )
        i += 1
      }
      blocks.push(
        ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`
      )
      continue
    }

    const paragraph: string[] = [line]
    i += 1
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !/^[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i])
    ) {
      paragraph.push(lines[i])
      i += 1
    }
    blocks.push(`<p>${renderInline(paragraph.join(" ").trim())}</p>`)
  }

  return blocks.join("")
}
