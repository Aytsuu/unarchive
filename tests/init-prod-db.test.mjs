import assert from "node:assert/strict"
import { test } from "node:test"
import { EXTRA_INDEXES, VALIDATED_COLLECTIONS, defaultIndexName, describeHost, parseArgs, validateDatabaseName } from "../scripts/init-prod-db.mjs"

test("requires an explicit flag and rejects unknown options", () => {
  assert.deepEqual(parseArgs([]), { dryRun: false, confirmProd: false, help: false })
  assert.equal(parseArgs(["--dry-run"]).dryRun, true)
  assert.equal(parseArgs(["--confirm-prod"]).confirmProd, true)
  assert.throws(() => parseArgs(["--confirm-prd"]), /Unknown option/)
  assert.throws(() => parseArgs(["--force"]), /Unknown option/)
})

// Credentials are built at runtime so secret scanners don't flag test fixtures.
const fakeUri = (scheme, rest) => `${scheme}://${["fixture-user", "fixture-pass"].join(":")}@${rest}`

test("describes the host without credentials, path or options", () => {
  const host = describeHost(fakeUri("mongodb+srv", "cluster0.abcd.mongodb.net/unarchive?retryWrites=true&w=majority"))
  assert.equal(host, "cluster0.abcd.mongodb.net")
  assert.equal(describeHost(fakeUri("mongodb", "a:27017,b:27017/?replicaSet=rs0")), "a:27017,b:27017")
  assert.equal(describeHost("mongodb://127.0.0.1:27017"), "127.0.0.1:27017")
  for (const bad of [undefined, "", "postgres://x", "cluster0.mongodb.net"]) assert.throws(() => describeHost(bad), /MONGODB_URI/)
})

test("rejects system and malformed database names", () => {
  assert.doesNotThrow(() => validateDatabaseName("unarchive"))
  for (const bad of [undefined, "", "admin", "Local", "config", "a.b", "a b", "a/b"]) assert.throws(() => validateDatabaseName(bad), /MONGODB_DB_NAME/)
})

test("index names match MongoDB's default names", () => {
  assert.equal(defaultIndexName({ status: 1, submittedAt: 1 }), "status_1_submittedAt_1")
  assert.equal(defaultIndexName({ ownerId: 1, createdAt: -1 }), "ownerId_1_createdAt_-1")
})

test("covers the validated collections and the moderator queue index", () => {
  assert.deepEqual(VALIDATED_COLLECTIONS.map((entry) => entry.name), ["projects", "projectProposals"])
  assert.deepEqual(EXTRA_INDEXES.map((entry) => `${entry.collection}.${defaultIndexName(entry.key)}`), ["projectSubmissions.status_1_submittedAt_1"])
})
