import { execFileSync } from "child_process"
import path from "path"

const script = path.resolve(__dirname, "../../../../../scripts/validate-shared-secrets.js")

function run(env: NodeJS.ProcessEnv) {
  return execFileSync(process.execPath, [script], {
    env: { ...process.env, ...env },
    stdio: "pipe",
  })
}

describe("validate-shared-secrets.js", () => {
  const secret = "b".repeat(32)

  it("exits 0 when both secrets are strong", () => {
    expect(() =>
      run({
        ORDER_CONFIRM_SECRET: secret,
        REVALIDATE_SECRET: secret,
      })
    ).not.toThrow()
  })

  it("rejects placeholders", () => {
    expect(() =>
      run({
        ORDER_CONFIRM_SECRET: "replace-with-a-long-random-secret",
        REVALIDATE_SECRET: secret,
      })
    ).toThrow()
    expect(() =>
      run({
        ORDER_CONFIRM_SECRET: secret,
        REVALIDATE_SECRET: "change-me-please-change-me-please",
      })
    ).toThrow()
  })

  it("rejects missing ORDER_CONFIRM_SECRET", () => {
    expect(() =>
      run({
        ORDER_CONFIRM_SECRET: "",
        REVALIDATE_SECRET: secret,
      })
    ).toThrow()
  })

  it("rejects missing REVALIDATE_SECRET", () => {
    expect(() =>
      run({
        ORDER_CONFIRM_SECRET: secret,
        REVALIDATE_SECRET: "",
      })
    ).toThrow()
  })

  it("rejects whitespace-only secrets", () => {
    expect(() =>
      run({
        ORDER_CONFIRM_SECRET: "   ",
        REVALIDATE_SECRET: secret,
      })
    ).toThrow()
  })

  it("rejects secrets shorter than 32 characters", () => {
    expect(() =>
      run({
        ORDER_CONFIRM_SECRET: "a".repeat(31),
        REVALIDATE_SECRET: secret,
      })
    ).toThrow()
  })
})
