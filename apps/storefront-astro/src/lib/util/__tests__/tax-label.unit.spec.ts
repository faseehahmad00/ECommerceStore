import assert from "node:assert/strict"
import test from "node:test"
import { formatTaxLabel, resolveTaxRate } from "../tax-label.ts"

test("resolveTaxRate reads the first item tax line rate", () => {
  assert.equal(
    resolveTaxRate([{ tax_lines: [{ rate: 4, code: "COD-4" }] }], []),
    4
  )
})

test("resolveTaxRate falls back to shipping tax lines", () => {
  assert.equal(
    resolveTaxRate([], [{ tax_lines: [{ rate: 4 }] }]),
    4
  )
})

test("formatTaxLabel includes the percentage when present", () => {
  assert.equal(formatTaxLabel(4), "Tax (4%)")
  assert.equal(formatTaxLabel(null), "Tax")
  assert.equal(formatTaxLabel(0), "Tax")
})
