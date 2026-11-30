import assert from "node:assert/strict"
import { test } from "node:test"
import { canonicalProjectUrl, citationUrlForOrigin, CITATION_DEV_ORIGINS } from "../apps/web/lib/projects/citation-url.ts"
import { DEV_TRUSTED_ORIGINS } from "../packages/server/auth-config.ts"

test("uses the configured origin and validates the project identifier", () => {
  assert.equal(canonicalProjectUrl("https://unarchive.example/auth", "abcdef0123456789abcdef01"), "https://unarchive.example/projects/abcdef0123456789abcdef01")
  assert.equal(canonicalProjectUrl("http://localhost:3000", "ABCDEF0123456789ABCDEF01"), "http://localhost:3000/projects/abcdef0123456789abcdef01")
  for (const invalid of ["", "javascript:alert(1)", "https://user:pass@example.com", "not-a-url"]) assert.equal(canonicalProjectUrl(invalid, "abcdef0123456789abcdef01"), "")
  assert.equal(canonicalProjectUrl("https://unarchive.example", "../bad"), "")
})

test("canonical version URLs identify a valid immutable version", () => {
  assert.equal(canonicalProjectUrl("https://unarchive.example", "abcdef0123456789abcdef01", 2), "https://unarchive.example/projects/abcdef0123456789abcdef01/v/2")
  for (const version of [0, -1, 1.5, NaN, Number.MAX_SAFE_INTEGER + 1]) assert.equal(canonicalProjectUrl("https://unarchive.example", "abcdef0123456789abcdef01", version), "")
})

const canonical = "http://localhost:3000/projects/abcdef0123456789abcdef01/v/2"

test("development cites the trusted origin the page was opened on", () => {
  assert.equal(citationUrlForOrigin(canonical, "https://puma-extruding-crispy.ngrok-free.dev", false), "https://puma-extruding-crispy.ngrok-free.dev/projects/abcdef0123456789abcdef01/v/2")
  assert.equal(citationUrlForOrigin(canonical, "http://localhost:3000", false), canonical)
  assert.equal(citationUrlForOrigin(canonical, "http://localhost:3002", false), "http://localhost:3002/projects/abcdef0123456789abcdef01/v/2")
  assert.equal(citationUrlForOrigin(canonical, "http://127.0.0.1:3000", false), "http://127.0.0.1:3000/projects/abcdef0123456789abcdef01/v/2")
})

test("untrusted, malformed or missing origins keep the canonical URL", () => {
  for (const origin of ["https://evil.example", "http://puma.ngrok-free.dev", "https://ngrok-free.dev", "https://evil.example/.ngrok-free.dev", "javascript:alert(1)", "not-a-url", "", null, undefined]) assert.equal(citationUrlForOrigin(canonical, origin, false), canonical, String(origin))
  assert.equal(citationUrlForOrigin("", "https://puma-extruding-crispy.ngrok-free.dev", false), "")
  assert.equal(citationUrlForOrigin("https://other.example/elsewhere", "https://puma-extruding-crispy.ngrok-free.dev", false), "https://other.example/elsewhere")
})

test("production always keeps the canonical URL", () => {
  assert.equal(citationUrlForOrigin("https://app.example/projects/abcdef0123456789abcdef01", "https://puma-extruding-crispy.ngrok-free.dev", true), "https://app.example/projects/abcdef0123456789abcdef01")
  assert.equal(citationUrlForOrigin(canonical, "http://localhost:3002", true), canonical)
})

test("the client-side dev origins match the server's DEV_TRUSTED_ORIGINS", () => {
  assert.deepEqual([...CITATION_DEV_ORIGINS], [...DEV_TRUSTED_ORIGINS])
})
