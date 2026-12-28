import { toPostexPhone } from "../utils/phone"

describe("toPostexPhone", () => {
  it("normalizes E.164 and local formats to 03xxxxxxxxx", () => {
    expect(toPostexPhone("03001234567")).toBe("03001234567")
    expect(toPostexPhone("+923001234567")).toBe("03001234567")
    expect(toPostexPhone("923001234567")).toBe("03001234567")
    expect(toPostexPhone("0300-123-4567")).toBe("03001234567")
  })

  it("rejects invalid numbers", () => {
    expect(toPostexPhone("0211234567")).toBeNull()
    expect(toPostexPhone("")).toBeNull()
  })
})
