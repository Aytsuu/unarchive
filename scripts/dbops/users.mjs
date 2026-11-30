import { MongoClient } from "mongodb"
const uri = process.env.MONGODB_URI, name = process.env.MONGODB_DB_NAME
const u = new URL(uri)
if (!["127.0.0.1", "localhost"].includes(u.hostname) || u.port !== "27615" || name !== "unarchive") { console.error("Refusing"); process.exit(1) }
const mask = (e) => e ? e.replace(/^(.{2}).*(@.*)$/, "$1***$2") : e
const c = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 }); await c.connect(); const db = c.db(name)
for (const x of await db.collection("user").find().toArray()) console.log("user", String(x._id), x.name, mask(x.email), x.seedBatch ?? "", x.emailVerified, Object.keys(x).join(","))
for (const x of await db.collection("account").find().toArray()) console.log("account", String(x.userId), x.providerId)
for (const x of await db.collection("moderatorGrants").find().toArray()) console.log("grant", x.userId, x.revokedAt)
for (const x of await db.collection("session").find().toArray()) console.log("session", String(x.userId), x.expiresAt?.toISOString())
const demos = new Set()
for (const col of ["projects", "projectVersions", "projectSubmissions", "projectProposals"]) for (const d of await db.collection(col).find().toArray()) for (const k of [...(d.demos ?? []), ...(d.snapshot?.demos ?? []), ...(d.attachments ?? [])]) demos.add(k)
console.log("demoKeys", [...demos].join(" ") || "(none)")
console.log("bucket", process.env.R2_BUCKET_NAME, "r2 configured", !!(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY))
console.log("projects", (await db.collection("projects").find({}, { projection: { title: 1, seedBatch: 1, ownerId: 1 } }).toArray()).map((p) => `${p._id}|${p.title}|${p.seedBatch ?? ""}|${p.ownerId}`).join("\n"))
await c.close()
