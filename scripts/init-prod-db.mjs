// Prepares a production MongoDB database (Atlas) for Unarchive: creates the collections that need
// a validator and the indexes the app does not create on its own. Idempotent and non-destructive:
// it only creates collections and indexes; it never drops, deletes, updates documents or changes an
// existing collection's validator.
//
//   node --env-file=<file outside git> scripts/init-prod-db.mjs --dry-run
//   node --env-file=<file outside git> scripts/init-prod-db.mjs --confirm-prod
//
// Reads MONGODB_URI and MONGODB_DB_NAME. Prints only the host and the database name.
// See docs/RELEASE.md, "Initialize the production database".
import { MongoClient } from "mongodb"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { initializeProjectProposalsCollection, initializeProjectsCollection } from "./init-projects.mjs"

/** Collections created with a validator, and the initializer for each (from init-projects.mjs). */
export const VALIDATED_COLLECTIONS = [
  { name: "projects", initialize: initializeProjectsCollection, indexes: [{ ownerId: 1, createdAt: -1 }, { createdAt: -1 }, { referenceProjectIds: 1 }, { institutionId: 1, createdAt: -1 }] },
  { name: "projectProposals", initialize: initializeProjectProposalsCollection, indexes: [{ projectId: 1, createdAt: -1 }, { senderId: 1, createdAt: -1 }] },
]

/**
 * Indexes the app reads with but never creates at runtime. Keep these identical to their other
 * definitions (same keys, options and default names) so a later createIndex elsewhere is a no-op.
 * Every other collection (auth, versions, notifications, saved, metrics, legal, rate limits,
 * webhooks, API keys) creates its own indexes on first use.
 */
export const EXTRA_INDEXES = [
  // Moderator queue: oldest pending submissions first (packages/domain/submissions.mjs).
  // Same spec as scripts/seed-moderation.mjs.
  { collection: "projectSubmissions", key: { status: 1, submittedAt: 1 }, options: {} },
]

/** Parses the command line. Unknown flags are an error so a typo can't turn into a write. */
export function parseArgs(argv) {
  const flags = { dryRun: false, confirmProd: false, help: false }
  for (const arg of argv) {
    if (arg === "--dry-run") flags.dryRun = true
    else if (arg === "--confirm-prod") flags.confirmProd = true
    else if (arg === "--help" || arg === "-h") flags.help = true
    else throw new Error(`Unknown option: ${arg}`)
  }
  return flags
}

/** The host part of a MongoDB URI without the scheme, credentials, path or options. Never returns the password. */
export function describeHost(uri) {
  const match = /^(mongodb(?:\+srv)?):\/\/(?:[^@/]*@)?([^/?]+)/.exec(uri ?? "")
  if (!match) throw new Error("MONGODB_URI must be a mongodb:// or mongodb+srv:// connection string.")
  return match[2]
}

export function validateDatabaseName(name) {
  if (!name || /[\\/\.\s"$*<>:|?\0]/.test(name) || ["admin", "local", "config"].includes(name.toLowerCase())) {
    throw new Error("MONGODB_DB_NAME must be a valid non-system database name.")
  }
}

/** The name MongoDB gives an index with no explicit name, for example `status_1_submittedAt_1`. */
export function defaultIndexName(key) {
  return Object.entries(key).map(([field, direction]) => `${field}_${direction}`).join("_")
}

async function existingIndexNames(db, collection) {
  try {
    return new Set((await db.collection(collection).indexes()).map((index) => index.name))
  } catch (error) {
    if (error?.code === 26) return new Set() // NamespaceNotFound: the collection doesn't exist yet.
    throw error
  }
}

/** Reads the current state and returns the planned actions without writing anything. */
export async function planInit(db) {
  const collections = new Map((await db.listCollections({}, { nameOnly: false }).toArray()).map((info) => [info.name, info]))
  const plan = []
  for (const { name, indexes } of VALIDATED_COLLECTIONS) {
    const info = collections.get(name)
    if (!info) plan.push({ action: "create collection with validator", collection: name })
    else if (!info.options?.validator) plan.push({ action: "WARNING: exists without a validator (left unchanged)", collection: name })
    const names = info ? await existingIndexNames(db, name) : new Set()
    for (const key of indexes) if (!names.has(defaultIndexName(key))) plan.push({ action: "create index", collection: name, index: defaultIndexName(key) })
  }
  for (const { collection, key } of EXTRA_INDEXES) {
    const names = await existingIndexNames(db, collection)
    if (!names.has(defaultIndexName(key))) plan.push({ action: "create index", collection, index: defaultIndexName(key) })
  }
  return plan
}

/** Applies the initializers. Each step is idempotent. */
export async function applyInit(db) {
  for (const { initialize } of VALIDATED_COLLECTIONS) await initialize(db)
  for (const { collection, key, options } of EXTRA_INDEXES) await db.collection(collection).createIndex(key, options)
}

function printPlan(plan) {
  if (!plan.length) return console.log("Nothing to do: collections, validators and indexes are already in place.")
  for (const step of plan) console.log(`- ${step.action}: ${step.collection}${step.index ? ` (${step.index})` : ""}`)
}

const USAGE = "Usage: node --env-file=<file outside git> scripts/init-prod-db.mjs (--dry-run | --confirm-prod)"

async function main() {
  const flags = parseArgs(process.argv.slice(2))
  if (flags.help) return console.log(USAGE)
  if (!flags.dryRun && !flags.confirmProd) {
    console.error(`Refusing to write without --confirm-prod. Run with --dry-run first.\n${USAGE}`)
    process.exitCode = 1
    return
  }
  const uri = process.env.MONGODB_URI
  const name = process.env.MONGODB_DB_NAME
  const host = describeHost(uri)
  validateDatabaseName(name)
  console.log(`Target: host ${host}, database "${name}"${flags.dryRun ? " (dry run, no writes)" : ""}`)

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000, appName: "unarchive-init-prod-db" })
  try {
    await client.connect()
    const db = client.db(name)
    const plan = await planInit(db)
    printPlan(plan)
    if (flags.dryRun) return
    await applyInit(db)
    const after = await planInit(db)
    if (after.some((step) => !step.action.startsWith("WARNING"))) throw new Error("Some steps did not apply.")
    const unvalidated = after.map((step) => step.collection)
    console.log(unvalidated.length
      ? `Done. Indexes are in place, but ${unvalidated.join(", ")} has no validator; it was left unchanged (add one with collMod after checking the existing documents).`
      : "Done. Collections, validators and indexes are in place.")
  } finally {
    await client.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    // Driver errors can echo the URI; print only our own messages and the error code.
    const own = error instanceof Error && /^(Unknown option|MONGODB_|Some steps)/.test(error.message)
    console.error(own ? error.message : `Could not initialize the database${error?.code ? ` (code ${error.code})` : ""}. Check MONGODB_URI, the network access list and the database user.`)
    process.exitCode = 1
  })
}
