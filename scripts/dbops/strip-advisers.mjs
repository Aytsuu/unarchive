// Remove "(Adviser)" contributors from seeded projects, versions and submissions on the local dev DB.
//   node --env-file=.env.local scripts/dbops/strip-advisers.mjs [--apply]
import { MongoClient } from "mongodb"
const uri = process.env.MONGODB_URI, name = process.env.MONGODB_DB_NAME
const u = new URL(uri)
if (!["127.0.0.1", "localhost"].includes(u.hostname) || u.port !== "27615" || name !== "unarchive") throw new Error("Refusing: not the local dev DB")
const apply = process.argv.includes("--apply")
const adviser = /\(\s*adviser\s*\)\s*$/i
const c = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 }); await c.connect(); const db = c.db(name)
const targets = [["projects", "contributors"], ["projectVersions", "snapshot.contributors"], ["projectSubmissions", "snapshot.contributors"]]
for (const [collection, field] of targets) {
  const filter = { seedBatch: "dev-seed-2026-11-30", [field]: adviser }
  const count = await db.collection(collection).countDocuments(filter)
  if (apply && count) {
    const result = await db.collection(collection).updateMany(filter, { $pull: { [field]: adviser } })
    console.log(`${collection}: ${result.modifiedCount} updated`)
  } else console.log(`${collection}: ${count} with an adviser${apply ? "" : " (dry run)"}`)
}
const left = await db.collection("projects").countDocuments({ contributors: adviser })
console.log("projects still listing an adviser:", left)
await c.close()
