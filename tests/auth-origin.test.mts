import assert from "node:assert/strict"
import { test } from "node:test"
import { requestOrigin, sameOrigin } from "../apps/web/lib/legal/origin.ts"

const request = (origin: string) => new Request("http://localhost:3002/signup", { headers: { origin } })

test("development accepts the loopback port the page is using", () => {
  const previous = process.env.NODE_ENV
  process.env.NODE_ENV = "development"
  process.env.BETTER_AUTH_URL = "http://localhost:3000"
  try {
    assert.equal(requestOrigin(request("http://localhost:3002")), "http://localhost:3002")
    assert.equal(sameOrigin(request("http://localhost:3002")), true)
    assert.equal(sameOrigin(request("https://evil.example")), false)
  } finally {
    process.env.NODE_ENV = previous
  }
})

test("production keeps the configured auth origin", () => {
  const previous = process.env.NODE_ENV
  process.env.NODE_ENV = "production"
  process.env.BETTER_AUTH_URL = "https://app.example"
  try {
    assert.equal(requestOrigin(request("http://localhost:3002")), "https://app.example")
  } finally {
    process.env.NODE_ENV = previous
  }
})

const NGROK = "https://puma-extruding-crispy.ngrok-free.dev"
const NGROK_HOST = "puma-extruding-crispy.ngrok-free.dev"
// Next dev sees tunnel traffic as plain http on its own port; the public host is in Host or X-Forwarded-Host.
const arriving = (headers: Record<string, string>) => new Request("http://localhost:3000/api/projects/x/saved", { method: "PUT", headers })

function development(run: () => void, extra?: string) {
  const previous = { node: process.env.NODE_ENV, url: process.env.BETTER_AUTH_URL, extra: process.env.DEV_TRUSTED_ORIGINS }
  process.env.NODE_ENV = "development"
  process.env.BETTER_AUTH_URL = "http://localhost:3000"
  if (extra === undefined) delete process.env.DEV_TRUSTED_ORIGINS
  else process.env.DEV_TRUSTED_ORIGINS = extra
  try { run() } finally {
    process.env.NODE_ENV = previous.node
    if (previous.url === undefined) delete process.env.BETTER_AUTH_URL
    else process.env.BETTER_AUTH_URL = previous.url
    if (previous.extra === undefined) delete process.env.DEV_TRUSTED_ORIGINS
    else process.env.DEV_TRUSTED_ORIGINS = previous.extra
  }
}

test("development accepts the ngrok origin on the ngrok host", () => development(() => {
  const viaHost = arriving({ origin: NGROK, host: NGROK_HOST })
  assert.equal(requestOrigin(viaHost), NGROK)
  assert.equal(sameOrigin(viaHost), true)
  // Tunnels that rewrite Host keep the public host in X-Forwarded-Host.
  assert.equal(sameOrigin(arriving({ origin: NGROK, host: "localhost:3000", "x-forwarded-host": NGROK_HOST })), true)
  assert.equal(sameOrigin(arriving({ origin: NGROK, host: `${NGROK_HOST}:443` })), true)
}))

test("development rejects a localhost origin sent to the ngrok host", () => development(() => {
  const spoofed = arriving({ origin: "http://localhost:3000", host: NGROK_HOST })
  assert.notEqual(requestOrigin(spoofed), "http://localhost:3000")
  assert.equal(sameOrigin(spoofed), false)
  assert.equal(sameOrigin(arriving({ origin: "http://localhost:3000", host: "localhost:3000", "x-forwarded-host": NGROK_HOST })), false)
  // An ngrok origin sent to localhost, or a different ngrok subdomain, is rejected too.
  assert.equal(sameOrigin(arriving({ origin: NGROK, host: "localhost:3000" })), false)
  assert.equal(sameOrigin(arriving({ origin: "https://other.ngrok-free.dev", host: NGROK_HOST })), false)
  assert.equal(sameOrigin(arriving({ host: NGROK_HOST })), false)
}))

test("development accepts localhost only on the port the request reached", () => development(() => {
  assert.equal(sameOrigin(arriving({ origin: "http://localhost:3000", host: "localhost:3000" })), true)
  assert.equal(sameOrigin(arriving({ origin: "http://127.0.0.1:3000", host: "127.0.0.1:3000" })), true)
  assert.equal(sameOrigin(arriving({ origin: "http://[::1]:3000", host: "[::1]:3000" })), true)
  assert.equal(sameOrigin(arriving({ origin: "http://localhost:3002", host: "localhost:3000" })), false)
  assert.equal(sameOrigin(arriving({ origin: "https://localhost:3000", host: "localhost:3000" })), false)
  assert.equal(sameOrigin(arriving({ origin: "http://localhost:3000" })), true)
}))

test("development rejects untrusted hosts even when origin and host agree", () => development(() => {
  const rebound = arriving({ origin: "http://evil.example", host: "evil.example" })
  assert.equal(sameOrigin(rebound), false)
  assert.equal(sameOrigin(arriving({ origin: "https://evil.example", host: "evil.example" })), false)
  assert.equal(sameOrigin(arriving({ origin: "https://ngrok-free.dev.evil.example", host: "ngrok-free.dev.evil.example" })), false)
}))

test("DEV_TRUSTED_ORIGINS adds other tunnels in development", () => {
  development(() => {
    assert.equal(sameOrigin(arriving({ origin: "https://tidy-fox.trycloudflare.com", host: "tidy-fox.trycloudflare.com" })), true)
  }, " https://*.trycloudflare.com , ")
  development(() => {
    assert.equal(sameOrigin(arriving({ origin: "https://tidy-fox.trycloudflare.com", host: "tidy-fox.trycloudflare.com" })), false)
  })
})

test("production ignores the dev list and the request host", () => {
  const previous = { node: process.env.NODE_ENV, url: process.env.BETTER_AUTH_URL }
  process.env.NODE_ENV = "production"
  process.env.BETTER_AUTH_URL = "https://app.example"
  try {
    assert.equal(requestOrigin(arriving({ origin: NGROK, host: NGROK_HOST })), "https://app.example")
    assert.equal(sameOrigin(arriving({ origin: NGROK, host: NGROK_HOST })), false)
    assert.equal(sameOrigin(arriving({ origin: "http://localhost:3000", host: "localhost:3000" })), false)
    assert.equal(sameOrigin(arriving({ origin: "https://app.example", host: NGROK_HOST })), true)
  } finally {
    process.env.NODE_ENV = previous.node
    if (previous.url === undefined) delete process.env.BETTER_AUTH_URL
    else process.env.BETTER_AUTH_URL = previous.url
  }
})
