import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import { earlyAccessEnabled, isEarlyAccessPublicPath } from "../apps/web/lib/early-access.ts"

test("the mode fails closed in production and is opt-in in development", () => {
  assert.equal(earlyAccessEnabled({ NODE_ENV: "production" }), true)
  assert.equal(earlyAccessEnabled({ NODE_ENV: "production", EARLY_ACCESS_MODE: "on" }), true)
  assert.equal(earlyAccessEnabled({ NODE_ENV: "production", EARLY_ACCESS_MODE: " OFF " }), false)
  assert.equal(earlyAccessEnabled({ NODE_ENV: "production", EARLY_ACCESS_MODE: "no" }), true)
  assert.equal(earlyAccessEnabled({ NODE_ENV: "development" }), false)
  assert.equal(earlyAccessEnabled({ NODE_ENV: "development", EARLY_ACCESS_MODE: "on" }), true)
})

test("the landing page, legal pages and their static files stay public", () => {
  for (const path of ["/", "/privacy", "/terms", "/terms/", "/robots.txt", "/sitemap.xml", "/favicon.ico", "/_next/static/chunks/a.js", "/_next/image", "/assets/demos/save.mp4", "/assets/brand/logo.svg", "/publish/undo-arrow.svg", "/icon.png", "/apple-icon.png", "/_vercel/insights/script.js", "/_vercel/insights/view", "/_vercel/speed-insights/script.js", "/_vercel/speed-insights/vitals"]) {
    assert.equal(isEarlyAccessPublicPath(path), true, path)
  }
})

test("every other page and API is blocked, including sign-in and auth", () => {
  for (const path of ["/home", "/login", "/signup", "/verify-email", "/forgot-password", "/reset-password", "/get-to-know", "/publish", "/projects/6b0c6ac86dc9e30b4de015b9", "/topics/health", "/admin/reports", "/contact", "/components", "/privacy-extra", "/api", "/api/auth/sign-in/email", "/api/auth/callback/google", "/api/auth/sign-up/email", "/api/projects", "/api/projects/x.json", "/api/mcp", "/api/notifications"]) {
    assert.equal(isEarlyAccessPublicPath(path), false, path)
  }
})

test("the proxy answers 404 with noindex for blocked pages and APIs", async () => {
  const source = await readFile(new URL("../apps/web/proxy.ts", import.meta.url), "utf8")
  assert.match(source, /earlyAccessEnabled\(\) \|\| isEarlyAccessPublicPath\(pathname\)\) return NextResponse\.next\(\)/)
  assert.match(source, /status: 404/)
  assert.match(source, /"x-robots-tag": "noindex, nofollow"/)
  assert.match(source, /notFound\.pathname = "\/_early-access\/not-found"/)
})

test("the landing header shows the notice instead of Log in / Get Started while the mode is on", async () => {
  const page = await readFile(new URL("../apps/web/app/page.tsx", import.meta.url), "utf8")
  assert.match(page, /account=\{earlyAccessEnabled\(\) \? <LandingEarlyAccessNotice \/> :/)
  const landing = await readFile(new URL("../apps/web/components/landing/landing-page.tsx", import.meta.url), "utf8")
  assert.match(landing, /We&apos;re still preparing Unarchive\. Opening soon\./)
  assert.match(landing, /<span className="sm:hidden">Opening soon<\/span>/)
})
