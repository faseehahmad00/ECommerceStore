import { resolveSortGroup } from "../../search/helpers/sort-group"
import {
  letterNumberSearchBlob,
  getLetterNumberFallbackQueries,
} from "../../search/helpers/letter-number"

describe("resolveSortGroup", () => {
  it("uses metadata.sort_group", () => {
    expect(resolveSortGroup({ metadata: { sort_group: 2 } })).toBe(2)
    expect(resolveSortGroup({ metadata: { sort_group: "1" } })).toBe(1)
  })

  it("defaults to 0", () => {
    expect(resolveSortGroup({})).toBe(0)
    expect(resolveSortGroup({ metadata: { sort_group: "soon" } })).toBe(0)
    expect(resolveSortGroup({ metadata: { sort_group: -4 } })).toBe(0)
  })
})

describe("letterNumberSearchBlob", () => {
  it("indexes compact spaced and hyphen forms", () => {
    const blob = letterNumberSearchBlob("Lamp L 112")
    expect(blob).toContain("L112")
    expect(blob).toContain("L-112")
    expect(blob).toContain("L 112")
  })
})

describe("getLetterNumberFallbackQueries", () => {
  it("expands L112 variants", () => {
    const variants = getLetterNumberFallbackQueries("L112")
    expect(variants).toEqual(
      expect.arrayContaining(["L 112", "L-112"])
    )
  })
})
