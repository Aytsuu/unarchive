// Read-only summary of the seeded data.
import { MongoClient, ObjectId } from "mongodb"
const uri = process.env.MONGODB_URI, name = process.env.MONGODB_DB_NAME
const u = new URL(uri)
if (!["127.0.0.1", "localhost"].includes(u.hostname) || u.port !== "27615" || name !== "unarchive") throw new Error("Refusing")
const c = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 }); await c.connect(); const db = c.db(name)
const users = new Map((await db.collection("user").find().toArray()).map((x) => [String(x._id), x]))
const projects = await db.collection("projects").find().sort({ createdAt: -1 }).toArray()
const title = new Map(projects.map((p) => [String(p._id), p.title]))
for (const p of projects) {
  const [reads, stars, saves] = await Promise.all(["projectViews", "projectStars", "projectSaves"].map((n) => db.collection(n).countDocuments({ projectId: p._id })))
  console.log([String(p._id), p.createdAt.toISOString().slice(0, 10), users.get(p.ownerId)?.name, p.title, (p.topics ?? []).join("; "), `${p.institution}${p.campus ? " — " + p.campus : ""}`, `demos=${p.demos.length}`, `v${p.currentVersion}`, `reads=${reads} stars=${stars} saves=${saves}`, `cites=${(p.referenceProjectIds ?? []).map((id) => title.get(id)?.split(":")[0].slice(0, 40)).join(" / ")}`].join(" | "))
}
for (const s of await db.collection("projectSubmissions").find({ status: { $ne: "approved" } }).toArray()) console.log("submission", s.status, users.get(s.ownerId)?.name, s.snapshot.title)
const newUsers = [...users.values()].filter((x) => x.seedBatch === "dev-seed-2026-11-30")
console.log("new users", newUsers.map((x) => x.name).join(", "))
const inbox = await db.collection("notifications").aggregate([{ $group: { _id: { r: "$recipientId", t: "$type", unread: { $eq: ["$readAt", null] } }, n: { $sum: 1 } } }]).toArray()
const paolo = inbox.filter((x) => x._id.r === "6b09640c884c33e055b8bf35").map((x) => `${x._id.t}${x._id.unread ? "(unread)" : ""}=${x.n}`)
console.log("paolo notifications", paolo.join(" "))
const starsBy = await db.collection("projectStars").aggregate([{ $group: { _id: "$userId", n: { $sum: 1 } } }]).toArray()
console.log("stars by users", starsBy.length, "saves by users", (await db.collection("projectSaves").distinct("userId")).length)
await c.close()
