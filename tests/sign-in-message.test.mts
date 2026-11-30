import assert from "node:assert/strict"
import { test } from "node:test"
import { signInErrorMessage } from "../apps/web/lib/auth/sign-in-message.ts"

test("an origin block or server error is a service failure, not a bad password", () => {
  const message = signInErrorMessage({ status: 403, code: "INVALID_ORIGIN", message: "Invalid origin" })
  assert.equal(message, "Something went wrong on our end, please try again")
  assert.doesNotMatch(message, /credentials|password/i)
  assert.equal(signInErrorMessage({ status: 403, message: "Missing or null Origin" }), message)
  assert.equal(signInErrorMessage({ status: 403, code: "CROSS_SITE_NAVIGATION_LOGIN_BLOCKED" }), message)
  assert.equal(signInErrorMessage({ status: 500 }), message)
})

test("credential and rate-limit failures keep their own messages", () => {
  assert.match(signInErrorMessage({ status: 401, code: "INVALID_EMAIL_OR_PASSWORD" }), /credentials/)
  assert.match(signInErrorMessage({ status: 429 }), /Too many attempts/)
})
