import assert from "node:assert/strict"
import { test } from "node:test"
import { requiresCI } from "../.github/scripts/ci-changes.mjs"

const file = (filename, extra = {}) => ({ filename, ...extra })

test("documentation-only changes skip expensive checks", () => {
  assert.equal(requiresCI([file("CHANGELOG.md"), file("docs/guide.md")]), false)
})

test("code, mixed changes, and documentation renamed from code require checks", () => {
  assert.equal(requiresCI([file("CHANGELOG.md"), file("apps/web/app/page.tsx")]), true)
  assert.equal(requiresCI([file("docs/notes.md", { previous_filename: "src/code.ts" })]), true)
  assert.equal(requiresCI([file("src/code.ts", { previous_filename: "docs/notes.md" })]), true)
})

test("unknown or truncated file lists fail closed", () => {
  assert.equal(requiresCI([]), true)
  assert.equal(requiresCI([{}]), true)
  assert.equal(requiresCI([file("docs/new.md", { status: "renamed" })]), true)
  assert.equal(requiresCI(Array.from({ length: 3000 }, () => file("docs/guide.md"))), true)
})
