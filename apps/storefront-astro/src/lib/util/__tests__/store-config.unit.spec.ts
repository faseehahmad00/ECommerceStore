import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

import { DEFAULT_STOREFRONT_SETTINGS } from "../../store-config/config.ts"
import {
  readablePrimary,
  setStoreConfig,
  storeConfig,
  storeLocale,
  themeCss,
  whatsappHref,
} from "../../store-config/index.ts"
import { bankTransferDiscountPercent, bankTransferEnabled } from "../bank-transfer.ts"
import { normalizePhone } from "../phone.ts"

test("the settings definition is identical in the backend", async () => {
  const here = await readFile(new URL("../../store-config/config.ts", import.meta.url), "utf8")
  const backend = await readFile(
    new URL("../../../../../backend/src/modules/storefront-settings/config.ts", import.meta.url),
    "utf8"
  )
  assert.equal(here, backend)
})

test("bank transfer needs an account, and only then gives a discount", () => {
  const checkout = {
    ...DEFAULT_STOREFRONT_SETTINGS.checkout,
    bank_transfer: true,
    bank_discount_percent: 5,
  }
  const use = (account_number: string) =>
    setStoreConfig({
      ...storeConfig(),
      country: "gb",
      settings: {
        ...DEFAULT_STOREFRONT_SETTINGS,
        checkout: { ...checkout, account_number },
      },
    })
  use("")
  assert.equal(bankTransferEnabled(), false)
  assert.equal(bankTransferDiscountPercent(), 0)
  use("000123")
  assert.equal(bankTransferEnabled(), true)
  assert.equal(bankTransferDiscountPercent(), 5)
  assert.equal(storeLocale(), "en-GB")
})

test("light main colours are darkened until white text is readable", () => {
  assert.equal(readablePrimary("#1f5fbf"), "#1f5fbf")
  assert.notEqual(readablePrimary("#ffe000"), "#ffe000")
  assert.match(themeCss(), /--brand-600:31 95 191/)
})

test("phone numbers", () => {
  assert.equal(normalizePhone("+1 (555) 010-0199"), "+15550100199")
  assert.equal(normalizePhone("12"), null)
  assert.equal(normalizePhone("call me"), null)
  assert.equal(whatsappHref("Hi", "+1 555 010 0199"), "https://wa.me/15550100199?text=Hi")
  assert.equal(whatsappHref(), null)
})
