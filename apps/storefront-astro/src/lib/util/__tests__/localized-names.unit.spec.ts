import assert from "node:assert/strict"
import test from "node:test"

import { brandLang, brandNameUr, displayBrand, displayCategoryName } from "../localized-names.ts"

const product = { metadata: { brand: "Acme", brand_ur: " ایکمی " } }

test("the Urdu brand comes from the product or its search hit", () => {
  assert.equal(brandNameUr(product), "ایکمی")
  assert.equal(brandNameUr({ brand_ur: "ایکمی" }), "ایکمی")
  assert.equal(brandNameUr({ metadata: {} }), null)
  assert.equal(brandNameUr(null), null)
})

test("displayBrand only changes Urdu pages", () => {
  assert.equal(displayBrand("Acme", "ur", product), "ایکمی")
  assert.equal(displayBrand("Acme", "en", product), "Acme")
  assert.equal(displayBrand("Acme", "ur"), "Acme")
  assert.equal(displayBrand(null, "ur", product), null)
  assert.equal(brandLang("ur", product), "ur")
  assert.equal(brandLang("ur"), "en")
})

test("category names use the name_ur metadata", () => {
  const category = { name: "Mugs", metadata: { name_ur: "مگ" } }
  assert.equal(displayCategoryName(category, "ur"), "مگ")
  assert.equal(displayCategoryName(category, "en"), "Mugs")
  assert.equal(displayCategoryName({ name: "Mugs" }, "ur"), "Mugs")
})
