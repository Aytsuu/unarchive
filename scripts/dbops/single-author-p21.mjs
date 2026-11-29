// Make P21 (Diego Cruz) a single-author project on the local dev DB, so the 1-author citation can be checked.
//   node --env-file=.env.local scripts/dbops/single-author-p21.mjs [--apply]
import { MongoClient, ObjectId } from "mongodb"
const uri = process.env.MONGODB_URI, name = process.env.MONGODB_DB_NAME
const u = new URL(uri)
if (!["127.0.0.1", "localhost"].includes(u.hostname) || u.port !== "27615" || name !== "unarchive") throw new Error("Refusing: not the local dev DB")
const apply = process.argv.includes("--apply")
const id = new ObjectId("6b0c6ac86dc9e30b4de015b9"), authors = ["Diego Cruz"]
const c = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 }); await c.connect(); const db = c.db(name)
const byProject = { $or: [{ projectId: id }, { projectId: id.toHexString() }], seedBatch: "dev-seed-2026-11-30" }
const targets = [["projects", { _id: id, seedBatch: "dev-seed-2026-11-30" }, "contributors"], ["projectVersions", byProject, "snapshot.contributors"], ["projectSubmissions", byProject, "snapshot.contributors"]]
for (const [collection, filter, field] of targets) {
  const docs = await db.collection(collection).find(filter, { projection: { [field]: 1 } }).toArray()
  console.log(collection, docs.length, "doc(s); before:", JSON.stringify(docs.map((d) => field.split(".").reduce((o, k) => o?.[k], d))))
  if (apply && docs.length) console.log(" ", (await db.collection(collection).updateMany(filter, { $set: { [field]: authors } })).modifiedCount, "updated")
}
await c.close()
