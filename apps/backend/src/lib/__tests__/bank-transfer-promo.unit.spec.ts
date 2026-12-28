import {
  BANK_TRANSFER_PROMO_CODE,
  isBankTransferPayment,
  isBankTransferPromoCode,
  promoCodesChanged,
  promoCodesForPayment,
  promotionDisplayLabel,
  withoutBankTransferPromo,
  withBankTransferPromo,
} from "../bank-transfer"

describe("bank-transfer promo codes", () => {
  it("recognizes the code regardless of case or spacing", () => {
    expect(isBankTransferPromoCode("BANKTRANSFER")).toBe(true)
    expect(isBankTransferPromoCode(" banktransfer ")).toBe(true)
    expect(isBankTransferPromoCode("SAVE10")).toBe(false)
  })

  it("adds nothing when the store gives no bank transfer discount", () => {
    expect(
      promoCodesForPayment({
        existingCodes: ["SAVE5", BANK_TRANSFER_PROMO_CODE],
        paymentMethod: "bank_transfer",
        discountPercent: 0,
      })
    ).toEqual(["SAVE5"])
  })

  it("treats only bank_transfer as the prepaid method", () => {
    expect(isBankTransferPayment("bank_transfer")).toBe(true)
    expect(isBankTransferPayment("BANK_TRANSFER")).toBe(true)
    expect(isBankTransferPayment("cod")).toBe(false)
    expect(isBankTransferPayment(undefined)).toBe(false)
  })

  it("strips the code from a client-entered list on COD", () => {
    expect(
      promoCodesForPayment({
        existingCodes: [],
        incomingCodes: ["SAVE5", "banktransfer"],
        paymentMethod: "cod",
      })
    ).toEqual(["SAVE5"])
  })

  it("uppercases customer-entered codes before they are stored on the cart", () => {
    expect(
      promoCodesForPayment({
        existingCodes: [],
        incomingCodes: ["  save250 "],
        paymentMethod: "cod",
      })
    ).toEqual(["SAVE250"])
  })

  it("adds the code when payment is bank transfer even if the client omitted it", () => {
    expect(
      promoCodesForPayment({
        existingCodes: ["SAVE5"],
        incomingCodes: ["SAVE5"],
        paymentMethod: "bank_transfer",
        discountPercent: 5,
      })
    ).toEqual(["SAVE5", BANK_TRANSFER_PROMO_CODE])
  })

  it("drops the code when switching an existing cart to COD", () => {
    expect(
      promoCodesForPayment({
        existingCodes: ["SAVE5", BANK_TRANSFER_PROMO_CODE],
        paymentMethod: "cod",
      })
    ).toEqual(["SAVE5"])
  })

  it("with/without helpers are stable", () => {
    expect(withoutBankTransferPromo(["BANKTRANSFER", "A", "banktransfer"])).toEqual(["A"])
    expect(withBankTransferPromo(["A", "BANKTRANSFER"])).toEqual([
      "A",
      BANK_TRANSFER_PROMO_CODE,
    ])
    expect(withBankTransferPromo(["A", "BANKTRANSFER"])).toEqual([
      "A",
      BANK_TRANSFER_PROMO_CODE,
    ])
  })

  it("labels the bank-transfer promotion for customers instead of showing the code", () => {
    expect(promotionDisplayLabel("banktransfer")).toBe("Bank transfer discount")
    expect(promotionDisplayLabel("SAVE10")).toBe("SAVE10")
  })

  it("detects whether the promo list actually changed", () => {
    expect(promoCodesChanged(["a", "BANKTRANSFER"], ["A", "banktransfer"])).toBe(false)
    expect(promoCodesChanged(["A"], ["A", "BANKTRANSFER"])).toBe(true)
  })
})
