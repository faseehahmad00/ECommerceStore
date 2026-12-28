import assert from "node:assert/strict"
import test from "node:test"
import {
  canStripOrderConfirmQueryToken,
  remainingSearchParamsWithoutToken,
  uniqueOrderConfirmTokens,
} from "../order-confirm-access.ts"

test("uniqueOrderConfirmTokens prefers cookie order and always ends with null", () => {
  assert.deepEqual(uniqueOrderConfirmTokens("cookie", "query"), [
    "cookie",
    "query",
    null,
  ])
  assert.deepEqual(uniqueOrderConfirmTokens(null, "query"), ["query", null])
  assert.deepEqual(uniqueOrderConfirmTokens(), [null])
})

test("canStripOrderConfirmQueryToken requires customer_id or winning cookie", () => {
  assert.equal(
    canStripOrderConfirmQueryToken({
      tokenFromQuery: "q",
      winningToken: "q",
      tokenFromCookie: "stale",
      ownerByCustomerId: false,
    }),
    false
  )
  assert.equal(
    canStripOrderConfirmQueryToken({
      tokenFromQuery: "q",
      winningToken: "cookie",
      tokenFromCookie: "cookie",
      ownerByCustomerId: false,
    }),
    true
  )
  assert.equal(
    canStripOrderConfirmQueryToken({
      tokenFromQuery: "q",
      winningToken: "q",
      tokenFromCookie: undefined,
      ownerByCustomerId: true,
    }),
    true
  )
  // Email-only ownership must not strip — session auth uses customer_id.
  assert.equal(
    canStripOrderConfirmQueryToken({
      tokenFromQuery: "q",
      winningToken: "q",
      tokenFromCookie: undefined,
      ownerByCustomerId: false,
    }),
    false
  )
})

test("remainingSearchParamsWithoutToken drops token and keeps others", () => {
  assert.equal(
    remainingSearchParamsWithoutToken({ token: "abc", ref: "email" }),
    "?ref=email"
  )
  assert.equal(remainingSearchParamsWithoutToken({ token: "abc" }), "")
  assert.equal(
    remainingSearchParamsWithoutToken({
      token: "abc",
      tag: ["a", "b"],
    }),
    "?tag=a&tag=b"
  )
})
