import assert from "node:assert/strict"
import { test } from "node:test"
import { deleteDemosFromR2 } from "../scripts/reset-projects.mjs"

const firstKey = "projects/11111111-1111-4111-8111-111111111111.png"
const secondKey = "projects/22222222-2222-4222-8222-222222222222.jpg"

test("R2 deletion uses only project keys in the configured bucket and closes the client", async () => {
  const environment = {
    R2_ACCOUNT_ID: "a".repeat(32), R2_ACCESS_KEY_ID: "test-access", R2_SECRET_ACCESS_KEY: "test-secret", R2_BUCKET_NAME: "project-tests",
  }
  const requests = []
  let destroyed = 0
  let options
  const createClient = (config) => {
    options = config
    return { send: async (command) => { requests.push(command.input) }, destroy: () => { destroyed++ } }
  }
  await deleteDemosFromR2([firstKey, secondKey], environment, createClient)
  assert.deepEqual(requests, [{ Bucket: "project-tests", Key: firstKey }, { Bucket: "project-tests", Key: secondKey }])
  assert.equal(options.endpoint, `https://${"a".repeat(32)}.r2.cloudflarestorage.com`)
  assert.equal(destroyed, 1)

  let clients = 0
  const failOnClient = () => { clients++; throw new Error("Unexpected client") }
  await deleteDemosFromR2([], {}, failOnClient)
  await assert.rejects(deleteDemosFromR2([firstKey], {}, failOnClient))
  await assert.rejects(deleteDemosFromR2(["other/object.png"], environment, failOnClient))
  assert.equal(clients, 0, "invalid keys or settings must be rejected before contacting R2")

  let closedAfterFailure = false
  await assert.rejects(deleteDemosFromR2([firstKey], environment, () => ({
    send: async () => { throw new Error("R2 failure") },
    destroy: () => { closedAfterFailure = true },
  })))
  assert.equal(closedAfterFailure, true, "R2 client closes even when deletion fails")
})
