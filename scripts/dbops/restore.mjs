// Restore documents from a snapshot made by snapshot.mjs. Replaces the documents of every collection in the
// snapshot (validators and indexes are left as they are now) and empties collections created after it.
// Usage: node --env-file=.env.local scripts/dbops/restore.mjs <snapshotDir> --yes
import { MongoClient, BSON } from "mongodb"
import { readFileSync } from "node:fs"
import { join } from "node:path"
const uri = process.env.MONGODB_URI, name = process.env.MONGODB_DB_NAME
const u = new URL(uri)
if (!["127.0.0.1", "localhost"].includes(u.hostname) || u.port !== "27615" || name !== "unarchive") { console.error("Refusing: not the local dev DB"); process.exit(1) }
const dir = process.argv[2]
if (!dir || !process.argv.includes("--yes")) { console.error("Usage: restore.mjs <snapshotDir> --yes"); process.exit(1) }
const manifest = BSON.EJSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"), { relaxed: false })
const c = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 }); await c.connect(); const db = c.db(name)
const existing = (await db.listCollections({}, { nameOnly: true }).toArray()).map((x) => x.name).filter((n) => !n.startsWith("system."))
for (const n of existing) if (!manifest.collections[n]) { const r = await db.collection(n).deleteMany({}); console.log(`${n}: not in snapshot, deleted ${r.deletedCount}`) }
for (const n of Object.keys(manifest.collections)) {
  const docs = BSON.EJSON.parse(readFileSync(join(dir, `${n}.ejson`), "utf8"), { relaxed: false })
  const coll = db.collection(n)
  await coll.deleteMany({})
  if (docs.length) await coll.insertMany(docs, { bypassDocumentValidation: true })
  console.log(`${n}: restored ${docs.length}`)
}
await c.close()
