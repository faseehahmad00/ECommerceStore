import fs from "fs"
import path from "path"

const configPath = path.resolve(__dirname, "../../../medusa-config.ts")

describe("medusa-config shared-secret gate", () => {
  it("skips validation when argv includes build", () => {
    const source = fs.readFileSync(configPath, "utf8")
    expect(source).toMatch(/process\.argv\.includes\("build"\)/)
    expect(source).toMatch(/isMedusaBuild/)
    expect(source).toMatch(/isJest/)
    expect(source).toMatch(/validate-shared-secrets\.js/)
  })
})
