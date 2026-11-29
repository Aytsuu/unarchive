// Read-only inventory of the local dev DB. Prints collection names, counts, options keys, indexes and a redacted shape sample.
import { MongoClient } from "mongodb"
const uri = process.env.MONGODB_URI, name = process.env.MONGODB_DB_NAME
const u = new URL(uri)
if (!["127.0.0.1", "localhost"].includes(u.hostname) || u.port !== "27615" || name !== "unarchive") { console.error("Refusing: not the local dev DB"); process.exit(1) }
function shape(v, d = 0) {
  if (v === null) return "null"
  if (Array.isArray(v)) return v.length ? [shape(v[0], d + 1), `len${v.length}`] : "[]"
  if (v instanceof Date) return "date"
  if (v?._bsontype) return v._bsontype
  if (typeof v === "object") { if (d > 2) return "obj"; const o = {}; for (const k of Object.keys(v)) o[k] = shape(v[k], d + 1); return o }
  return typeof v
}
const c = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 })
await c.connect()
const db = c.db(name)
const cols = await db.listCollections().toArray()
for (const col of cols.sort((a, b) => a.name.localeCompare(b.name))) {
  const coll = db.collection(col.name)
  const count = await coll.countDocuments()
  const idx = (await coll.indexes()).map((i) => i.name + (i.unique ? "(u)" : "") + (i.expireAfterSeconds !== undefined ? "(ttl)" : ""))
  const sample = await coll.findOne({}, { sort: { _id: -1 } })
  console.log(JSON.stringify({ name: col.name, type: col.type, count, validator: !!col.options?.validator && Object.keys(col.options.validator).length > 0, required: col.options?.validator?.$jsonSchema?.required, indexes: idx, shape: sample ? shape(sample) : null }))
}
await c.close()
