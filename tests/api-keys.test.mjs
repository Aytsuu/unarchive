import assert from "node:assert/strict"
import test from "node:test"
import { authenticateApiKey, createApiKey, listApiKeys, revokeApiKey } from "../packages/domain/api-keys.mjs"

function memoryDb(granted = ["alice", "bob"]) {
  const records = []
  const matches = (item, filter) => Object.entries(filter).every(([key, value]) => {
    if (key === "$or") return value.some((part) => matches(item, part))
    if (value && typeof value === "object" && "$gt" in value) return item[key] > value.$gt
    return item[key] === value
  })
  return {
    records,
    granted,
    collection(name) {
      if (name === "moderatorGrants") return { findOne: async ({ userId }) => granted.includes(userId) ? { userId, revokedAt: null } : null }
      assert.equal(name, "moderatorApiKeys")
      return {
        createIndex: async () => "hash_1",
        insertOne: async (doc) => { records.push({ ...doc }) },
        find: (filter) => ({ sort: () => ({ toArray: async () => records.filter((item) => matches(item, filter)) }) }),
        findOne: async (filter) => records.find((item) => matches(item, filter)) ?? null,
        updateOne: async (filter, update) => {
          const index = records.findIndex((item) => matches(item, filter))
          if (index < 0) return { modifiedCount: 0 }
          records[index] = { ...records[index], ...update.$set }
          return { modifiedCount: 1, matchedCount: 1 }
        },
      }
    },
  }
}

test("keys are secret, owner-scoped, and only disclosed at creation", async () => {
  const db = memoryDb()
  const { key, secret } = await createApiKey(db, { ownerId: "alice", name: "  Client  ", expiry: "30" })
  assert.match(secret, /^unarc_[A-Za-z0-9_-]{43}$/)
  assert.equal(key.name, "Client")
  assert.equal(key.snippet, `unarc_...${secret.slice(-4)}`)
  assert.equal(key.lastUsedAt, null)
  assert.ok(new Date(key.expiresAt) > new Date(key.createdAt))
  assert.notEqual(db.records[0].hash, secret)
  assert.equal(JSON.stringify(db.records).includes(secret), false)
  assert.deepEqual(await listApiKeys(db, "alice"), [key])
  assert.deepEqual(await listApiKeys(db, "bob"), [])
  assert.equal(await revokeApiKey(db, "bob", key.id), false)
  assert.deepEqual(await authenticateApiKey(db, secret), { ownerId: "alice", keyId: key.id })
  assert.ok((await listApiKeys(db, "alice"))[0].lastUsedAt)
  assert.equal(await revokeApiKey(db, "alice", key.id), true)
  assert.equal(await authenticateApiKey(db, secret), null)
  assert.deepEqual(await listApiKeys(db, "alice"), [])
})

test("rejects malformed, expired, and revoked-grant keys", async () => {
  const db = memoryDb()
  const { key, secret } = await createApiKey(db, { ownerId: "alice", name: "Client", expiry: "never" })
  assert.equal(key.expiresAt, null)
  assert.equal(await authenticateApiKey(db, "unarc_bad"), null)
  db.granted.splice(0, 1)
  assert.equal(await authenticateApiKey(db, secret), null)
  db.granted.push("alice")
  db.records[0] = { ...db.records[0], expiresAt: new Date(0) }
  assert.equal(await authenticateApiKey(db, secret), null)
  assert.deepEqual(await listApiKeys(db, "alice"), [])
})

test("validates names and expiration choices", async () => {
  const db = memoryDb()
  for (const input of [
    { ownerId: "alice", name: " ", expiry: "never" },
    { ownerId: "alice", name: "a".repeat(101), expiry: "never" },
    { ownerId: "alice", name: "Client", expiry: "invalid" },
    { ownerId: "", name: "Client", expiry: "30" },
  ]) await assert.rejects(() => createApiKey(db, input))
})
