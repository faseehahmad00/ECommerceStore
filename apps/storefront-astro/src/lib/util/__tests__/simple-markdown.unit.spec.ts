import assert from "node:assert/strict"
import test from "node:test"

import { renderSimpleMarkdown } from "../simple-markdown.ts"

test("renderSimpleMarkdown handles headings, emphasis, lists, links, and escapes HTML", () => {
  const html = renderSimpleMarkdown(`# Title

Hello **world** and *shop*.

- one
- two

1. first

[Contact](https://shop.example.com/us/contact)
<script>alert(1)</script>`)

  assert.match(html, /<h2>Title<\/h2>/)
  assert.match(html, /<strong>world<\/strong>/)
  assert.match(html, /<em>shop<\/em>/)
  assert.match(html, /<ul><li>one<\/li><li>two<\/li><\/ul>/)
  assert.match(html, /<ol><li>first<\/li><\/ol>/)
  assert.match(
    html,
    /href="https:\/\/shop\.example\.com\/us\/contact"/
  )
  assert.match(html, /&lt;script&gt;/)
  assert.doesNotMatch(html, /<script>/)
})
