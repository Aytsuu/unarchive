import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"))

test("each deployable workspace declares the same Next.js version as the root", async () => {
  const root = await readJson("../package.json")
  for (const app of ["web", "moderator"]) {
    const manifest = await readJson(`../apps/${app}/package.json`)
    assert.equal(manifest.dependencies?.next, root.dependencies.next, `${app} must declare its Next.js dependency`)
  }
})

test("production release builds remotely with Vercel project secrets", async () => {
  const workflow = await readFile(new URL("../.github/workflows/release.yml", import.meta.url), "utf8")
  assert.match(workflow, /vercel deploy --prod --yes/)
  assert.doesNotMatch(workflow, /vercel (?:build|pull)\b|--prebuilt/)
})

test("both Vercel apps install the complete root workspace for builds", async () => {
  const root = await readJson("../package.json")
  assert.ok(root.devDependencies["@tailwindcss/turbopack"])
  assert.ok(root.dependencies["@aws-sdk/client-s3"])
  for (const app of ["web", "moderator"]) {
    const config = await readJson(`../apps/${app}/vercel.json`)
    assert.equal(config.installCommand, "cd ../.. && npm ci --include=dev", `${app} must install root runtime and build dependencies`)
  }
})
