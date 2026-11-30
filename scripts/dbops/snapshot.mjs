// Full EJSON snapshot of the local dev DB: every collection's documents, options (validators) and indexes.
// Usage: node --env-file=.env.local scripts/dbops/snapshot.mjs <outDir>
import { MongoClient, BSON } from "mongodb"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
const uri = process.env.MONGODB_URI, name = process.env.MONGODB_DB_NAME
const u = new URL(uri)
if (!["127.0.0.1", "localhost"].includes(u.hostname) || u.port !== "27615" || name !== "unarchive") { console.error("Refusing: not the local dev DB"); process.exit(1) }
const out = process.argv[2]; if (!out) { console.error("Give an output folder"); process.exit(1) }
mkdirSync(out, { recursive: true })
const c = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 }); await c.connect(); const db = c.db(name)
const manifest = { database: name, takenAt: new Date().toISOString(), collections: {} }
for (const col of await db.listCollections().toArray()) {
  if (col.name.startsWith("system.")) continue
  const coll = db.collection(col.name)
  const docs = await coll.find().toArray()
  writeFileSync(join(out, `${col.name}.ejson`), BSON.EJSON.stringify(docs, { relaxed: false }))
  manifest.collections[col.name] = { count: docs.length, options: col.options, indexes: await coll.indexes() }
}
writeFileSync(join(out, "manifest.json"), BSON.EJSON.stringify(manifest, { relaxed: false }, 2))
console.log(Object.entries(manifest.collections).map(([k, v]) => `${k}=${v.count}`).join(" "))
await c.close()
