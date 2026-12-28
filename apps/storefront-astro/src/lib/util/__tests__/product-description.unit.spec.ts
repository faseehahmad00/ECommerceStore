import assert from "node:assert/strict"
import test from "node:test"

import {
  descriptionBlocks,
  firstTwoSentences,
  plainDescription,
  trimMetaDescription,
} from "../product-description-text.ts"

const TEXT =
  "Blue Mug\nEnamel mug for camping.\n\nMaterials and care\nSteel with an enamel coating.\nDishwasher safe.\n\n• 300 ml\n• 500 ml"

test("headings are found and a repeated title is dropped", () => {
  assert.deepEqual(descriptionBlocks(TEXT, { title: "blue mug" }), [
    { lines: ["Enamel mug for camping."] },
    {
      heading: "Materials and care",
      lines: ["Steel with an enamel coating.", "Dishwasher safe."],
    },
    { lines: ["• 300 ml", "• 500 ml"] },
  ])
  assert.deepEqual(descriptionBlocks(null), [])
})

test("plainDescription keeps every paragraph", () => {
  assert.equal(
    plainDescription(TEXT, { title: "Blue Mug" }),
    "Enamel mug for camping.\n\nMaterials and care\nSteel with an enamel coating.\nDishwasher safe.\n\n• 300 ml\n• 500 ml"
  )
})

test("summaries stay short and never cut a word", () => {
  assert.equal(firstTwoSentences("One. Two. Three.", "x"), "One. Two.")
  assert.equal(firstTwoSentences("", "Fallback"), "Fallback")
  const meta = trimMetaDescription("word ".repeat(80), "x", 50)
  assert.ok(meta.length <= 50 && meta.endsWith("word…"), meta)
})
