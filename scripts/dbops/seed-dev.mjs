// Dev-only reseed for Paolo's local DB (unarchive @ 127.0.0.1:27615).
// Keeps user accounts and sign-in data, clears everything else, then inserts realistic projects, versions,
// submissions, reads, stars, saves, proposals and notifications. Demo images are uploaded to the R2 dev bucket
// the app already uses (keys projects/<uuid>.jpg), exactly like the publish flow stores them.
//
//   node --env-file=.env.local scripts/dbops/seed-dev.mjs --images <dir> [--dry-run | --apply] [--manifest <file>]
import { MongoClient, ObjectId } from "mongodb"
import { createHash, randomUUID } from "node:crypto"
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { join, resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { PROJECT_TOPICS } from "../../apps/web/lib/project-topics.mjs"
import { PROJECT_DEMO_KEY_PATTERN } from "../../apps/web/lib/project-storage-keys.mjs"
import { parseProject } from "../../apps/web/lib/projects/validation.ts"
import { CURRENT_TERMS_VERSION, CURRENT_PRIVACY_VERSION, PUBLISH_CONFIRMATION_TEXT, PUBLISH_CONFIRMATION_TEXT_VERSION } from "../../apps/web/lib/legal/policy.ts"
import { referenceEventId, referenceGroupKey, starEventId, starGroupKey, notificationExpiry, REFERENCE_GROUP_WINDOW_MS } from "../../apps/web/lib/notifications/policy.ts"
import { projectsA } from "./seed/projects-a.mjs"
import { projectsB } from "./seed/projects-b.mjs"
import { projectsC } from "./seed/projects-c.mjs"
import { newUsers, pendingSubmissions, revisionSubmissions, proposals, revisions } from "./seed/extras.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const SEED = "dev-seed-2026-11-30"
const KEEP = ["user", "account", "session", "verification", "verificationResendCooldown", "moderatorGrants", "moderatorApiKeys", "legalDocuments", "userPolicyAcceptances", "notificationPreferences"]
const PAOLO = "6b09640c884c33e055b8bf35", MINA = "6b09bda2aae81c69afad6815", DIEGO = "6b09bda2aae81c69afad6816"
const args = process.argv.slice(2)
const apply = args.includes("--apply")
const imagesDir = args[args.indexOf("--images") + 1]
const manifestPath = args.includes("--manifest") ? args[args.indexOf("--manifest") + 1] : null
if (!args.includes("--images") || !imagesDir) throw new Error("Pass --images <dir>")

// Local target guard: never touch another database.
const uri = process.env.MONGODB_URI, dbName = process.env.MONGODB_DB_NAME
const target = new URL(uri)
if (!["127.0.0.1", "localhost"].includes(target.hostname) || target.port !== "27615" || dbName !== "unarchive") throw new Error("Refusing: not the local dev DB")

// Deterministic randomness so a rerun produces the same volumes.
let seed = 20261130
function rand() { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const int = (a, b) => a + Math.floor(rand() * (b - a + 1))
const pick = (list) => list[Math.floor(rand() * list.length)]
const sample = (list, n) => { const copy = [...list]; const out = []; while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]); return out }
const hex = (n) => Array.from({ length: n }, () => Math.floor(rand() * 16).toString(16)).join("")
const DAY = 86_400_000
const NOW = new Date()
const between = (from, to) => new Date(from.getTime() + rand() * Math.max(0, to.getTime() - from.getTime()))
// Manila daytime on a given date: YYYY-MM-DD at hh:mm +08:00
const manila = (date, hour, minute = 0) => new Date(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+08:00`)

// Publication order keeps every cited project older than the project citing it.
const PUBLISHED = { P18: "2026-03-12", P20: "2026-03-28", P03: "2026-04-15", P13: "2026-05-06", P21: "2026-05-20", P05: "2026-06-10", P11: "2026-06-24", P02: "2026-07-08", P06: "2026-07-22", P10: "2026-08-05", P04: "2026-08-19", P17: "2026-08-27", P09: "2026-09-02", P07: "2026-09-11", P01: "2026-09-20", P15: "2026-09-29", P08: "2026-10-20", P22: "2026-10-27", P16: "2026-10-31", P12: "2026-11-06", P23: "2026-11-12", P24: "2026-11-16", P14: "2026-11-21", P19: "2026-11-26" }

const catalogPath = resolve(here, "../../apps/web/public/data/philippine-institutions.json")
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"))
function institutionRef(name, campus) {
  const entries = catalog.filter((entry) => entry.name === name)
  if (entries.length !== 1) throw new Error(`Institution not found exactly once: ${name}`)
  const entry = entries[0]
  const campuses = entry.campuses && entry.campuses.length > 1 ? entry.campuses : []
  if (!campuses.length) { if (campus) throw new Error(`${name} has no campuses`); return { institution: entry.name, institutionId: entry.id } }
  const found = campuses.find((item) => item.name === campus)
  if (!found) throw new Error(`Campus ${campus} not found for ${name}`)
  return { institution: entry.name, institutionId: entry.id, campusId: found.id, campus: found.name }
}

const words = (text) => text.trim().split(/\s+/).length
const projects = [...projectsA, ...projectsB, ...projectsC]
const byKey = new Map(projects.map((project) => [project.key, project]))

async function main() {
  const client = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 })
  await client.connect()
  const db = client.db(dbName)
  try {
    // ---------- Users ----------
    const existing = await db.collection("user").find({}, { projection: { name: 1 } }).toArray()
    const ids = new Set(existing.map((user) => String(user._id)))
    for (const id of [PAOLO, MINA, DIEGO]) if (!ids.has(id)) throw new Error(`Expected existing user ${id}`)
    const owners = { paolo: PAOLO, mina: MINA, diego: DIEGO }
    const names = new Map(existing.map((user) => [String(user._id), user.name]))
    const userDocs = []
    for (const user of newUsers) {
      const found = await db.collection("user").findOne({ email: user.email }, { projection: { _id: 1 } })
      const _id = found?._id ?? new ObjectId()
      owners[user.key] = String(_id)
      names.set(String(_id), user.name)
      if (!found) userDocs.push({ _id, name: user.name, email: user.email, emailVerified: true, createdAt: manila(user.joined, int(8, 20), int(0, 59)), updatedAt: manila(user.joined, 21), seedBatch: SEED })
    }
    const everyone = Object.values(owners)

    // ---------- Projects (validated with the app's own parser) ----------
    const errors = []
    const ordered = [...projects].sort((a, b) => PUBLISHED[a.key].localeCompare(PUBLISHED[b.key]))
    const projectIds = new Map(projects.map((project) => [project.key, new ObjectId()]))
    const demoFiles = []
    const projectDocs = [], versionDocs = [], submissionDocs = [], confirmationDocs = []
    for (const p of ordered) {
      if (!PUBLISHED[p.key]) errors.push(`${p.key}: no publish date`)
      if (words(p.abstract) < 300) errors.push(`${p.key}: abstract has ${words(p.abstract)} words`)
      if (p.links.some((link) => /example\.(com|org|net)/i.test(link))) errors.push(`${p.key}: example link`)
      if (p.topics.some((topic) => !PROJECT_TOPICS.includes(topic))) errors.push(`${p.key}: bad topic`)
      if (p.demos.length > 3) errors.push(`${p.key}: too many demos`)
      for (const ref of p.refs ?? []) if (!byKey.has(ref) || PUBLISHED[ref] >= PUBLISHED[p.key]) errors.push(`${p.key}: reference ${ref} must exist and be older`)
      if (!owners[p.owner]) errors.push(`${p.key}: unknown owner ${p.owner}`)
      const ref = institutionRef(p.institution, p.campus)
      const referenceProjectIds = (p.refs ?? []).map((key) => projectIds.get(key).toHexString())
      const input = parseProject({ projectType: "thesis", title: p.title, abstract: p.abstract, ...ref, dateStarted: p.dateStarted, dateEnded: p.dateEnded, topics: p.topics, referenceProjectIds, links: p.links, contributors: p.contributors, consents: { permission: true, contributorsPermission: true, detailsAccurate: true, universityIp: true } })
      const demos = p.demos.map((name) => {
        const file = join(imagesDir, `${name}.jpg`)
        if (!existsSync(file)) errors.push(`${p.key}: missing image ${file}`)
        const key = `projects/${randomUUID()}.jpg`
        if (!PROJECT_DEMO_KEY_PATTERN.test(key)) errors.push("bad key")
        demoFiles.push({ project: p.key, name, file, key })
        return key
      })
      const _id = projectIds.get(p.key)
      const publishedAt = manila(PUBLISHED[p.key], int(9, 18), int(0, 59))
      const submittedAt = new Date(publishedAt.getTime() - int(20, 70) * 3_600_000)
      const v1 = { ...input, demos }
      const revision = revisions[p.key]
      const current = revision ? revision.apply({ ...v1, referenceProjectIds: [...(v1.referenceProjectIds ?? [])], links: [...v1.links] }, (key) => projectIds.get(key).toHexString()) : v1
      const revisedAt = revision ? new Date(Math.min(publishedAt.getTime() + revision.afterDays * DAY, NOW.getTime() - 3_600_000)) : publishedAt
      projectDocs.push({ _id, ownerId: owners[p.owner], ...current, createdAt: publishedAt, updatedAt: revisedAt, currentVersion: revision ? 2 : 1, seedBatch: SEED })
      const snapshot = (values, at) => {
        const s = { title: values.title }
        for (const key of ["abstract", "institution", "institutionId", "campusId", "campus", "campusCustom", "dateStarted", "dateEnded", "projectType", "topics", "referenceProjectIds", "contributors", "links", "demos"]) if (values[key] !== undefined && values[key] !== null) s[key] = Array.isArray(values[key]) ? [...values[key]] : values[key]
        s.createdAt = publishedAt
        if (!s.demos) s.demos = []
        if (s.referenceProjectIds?.length) s.references = s.referenceProjectIds.map((id) => ({ id, title: projects.find((item) => projectIds.get(item.key).toHexString() === id).title }))
        return s
      }
      versionDocs.push({ projectId: _id, version: 1, kind: "published", capturedAt: publishedAt, snapshot: snapshot(v1), seedBatch: SEED })
      if (revision) {
        const body = snapshot(current)
        versionDocs.push({ projectId: _id, version: 2, kind: "revision", capturedAt: revisedAt, snapshot: body, editKey: randomUUID(), editDigest: createHash("sha256").update(JSON.stringify(body)).digest("hex"), seedBatch: SEED })
      }
      const { consents, ...snapshotFields } = v1
      submissionDocs.push({ _id: new ObjectId(), projectId: _id, ownerId: owners[p.owner], status: "approved", submittedAt, decidedAt: publishedAt, decidedBy: PAOLO, snapshot: { ...snapshotFields, referenceProjectIds: [...(v1.referenceProjectIds ?? [])], topics: [...(v1.topics ?? [])] }, consents, seedBatch: SEED })
      confirmationDocs.push({ projectId: _id, userId: owners[p.owner], rightsPermissionConfirmed: true, informationAndContributorsConfirmed: true, termsVersion: CURRENT_TERMS_VERSION, confirmationTextVersion: PUBLISH_CONFIRMATION_TEXT_VERSION, confirmationText: { ...PUBLISH_CONFIRMATION_TEXT }, confirmedAt: submittedAt, seedBatch: SEED })
    }

    // ---------- Moderator queue: pending and revision-requested submissions ----------
    for (const s of [...pendingSubmissions, ...revisionSubmissions]) {
      const ref = institutionRef(s.institution, s.campus)
      const input = parseProject({ projectType: "thesis", title: s.title, abstract: s.abstract, ...ref, dateStarted: s.dateStarted, dateEnded: s.dateEnded, topics: s.topics, links: s.links, contributors: s.contributors, consents: { permission: true, contributorsPermission: true, detailsAccurate: true, universityIp: true } })
      if (input.links.some((link) => /example\./i.test(link))) errors.push(`${s.title}: example link`)
      const { consents, ...fields } = input
      const submittedAt = new Date(NOW.getTime() - s.daysAgo * DAY - int(1, 8) * 3_600_000)
      const _id = new ObjectId()
      const doc = { _id, ownerId: owners[s.owner], status: s.reason ? "changes_requested" : "pending", submittedAt, snapshot: { ...fields, referenceProjectIds: [], demos: [], dateStarted: fields.dateStarted ?? "", dateEnded: fields.dateEnded ?? "" }, consents, seedBatch: SEED }
      if (s.reason) Object.assign(doc, { decidedAt: new Date(submittedAt.getTime() + int(18, 40) * 3_600_000), decidedBy: PAOLO, revisionReason: s.reason })
      submissionDocs.push(doc)
    }

    // ---------- Reads, stars, saves ----------
    const reads = [], stars = [], saves = []
    for (const doc of projectDocs) {
      const ageDays = (NOW - doc.createdAt) / DAY
      const count = Math.round(Math.min(340, 18 + ageDays * (0.6 + rand() * 1.6)) * (doc.demos.length ? 1.25 : 1))
      for (let i = 0; i < count; i++) reads.push({ projectId: doc._id, userId: "__daily_ip__", visitId: hex(64), createdAt: between(doc.createdAt, NOW), seedBatch: SEED })
    }
    for (const userId of everyone) {
      const candidates = projectDocs.filter((doc) => doc.ownerId !== userId)
      for (const doc of sample(candidates, int(3, 8))) stars.push({ projectId: doc._id, userId, createdAt: between(new Date(Math.max(doc.createdAt.getTime() + 3_600_000, NOW.getTime() - 120 * DAY)), NOW), seedBatch: SEED })
      for (const doc of sample(candidates, userId === PAOLO ? 6 : int(2, 6))) saves.push({ projectId: doc._id, userId, createdAt: between(doc.createdAt, NOW), seedBatch: SEED })
    }

    // ---------- Notification outbox (already processed) and inbox ----------
    const events = [], inbox = []
    const fresh = (at) => notificationExpiry(at) > NOW
    const readAtFor = (at) => (NOW - at > 5 * DAY ? new Date(at.getTime() + int(2, 30) * 3_600_000) : null)
    const ownerOf = new Map(projectDocs.map((doc) => [doc._id.toHexString(), doc.ownerId]))
    for (const s of submissionDocs.filter((item) => item.status !== "pending")) {
      const type = s.status === "approved" ? "project.publish_approved" : "project.revision_requested"
      const eventId = `${type}:${s._id}`, at = s.decidedAt, projectId = String(s.projectId ?? s._id)
      events.push({ eventId, type, schemaVersion: 1, subjectId: String(s._id), submissionId: String(s._id), projectId, recipientId: s.ownerId, actorId: PAOLO, occurredAt: at, state: "processed", attempts: 1, nextAttemptAt: at, seedBatch: SEED })
      if (fresh(at)) inbox.push({ recipientId: s.ownerId, dedupeKey: `${eventId}:${s.ownerId}`, groupKey: `${eventId}:${s.ownerId}`, type, category: "moderation", submissionId: String(s._id), projectId, eventIds: [eventId], count: 1, firstOccurredAt: at, lastOccurredAt: at, readAt: s.status === "approved" ? readAtFor(at) : null, createdAt: at, updatedAt: at, expiresAt: notificationExpiry(at), seedBatch: SEED })
    }
    for (const doc of projectDocs) for (const referencedProjectId of doc.referenceProjectIds ?? []) {
      const projectId = doc._id.toHexString(), at = doc.createdAt
      const firstVersionHasIt = versionDocs.find((v) => v.projectId.equals(doc._id) && v.version === 1).snapshot.referenceProjectIds?.includes(referencedProjectId)
      const version = firstVersionHasIt ? 1 : 2
      const occurredAt = version === 1 ? at : doc.updatedAt
      const eventId = referenceEventId(projectId, version, referencedProjectId)
      events.push({ eventId, type: "project.referenced", schemaVersion: 1, subjectId: referencedProjectId, actorId: doc.ownerId, referencingProjectId: projectId, referencedProjectId, occurredAt, state: "processed", attempts: 1, nextAttemptAt: occurredAt, seedBatch: SEED })
      const recipientId = ownerOf.get(referencedProjectId)
      if (recipientId !== doc.ownerId && fresh(occurredAt)) inbox.push({ recipientId, dedupeKey: `${eventId}:${recipientId}`, groupKey: referenceGroupKey(recipientId, referencedProjectId), type: "project.referenced", category: "project_reference", referencedProjectId, latestReferencingProjectId: projectId, eventIds: [eventId], count: 1, firstOccurredAt: occurredAt, lastOccurredAt: occurredAt, readAt: readAtFor(occurredAt), createdAt: occurredAt, updatedAt: occurredAt, expiresAt: notificationExpiry(occurredAt), seedBatch: SEED })
    }
    const starGroups = new Map()
    for (const star of [...stars].sort((a, b) => a.createdAt - b.createdAt)) {
      const projectId = star.projectId.toHexString(), recipientId = ownerOf.get(projectId)
      const eventId = starEventId(projectId, star.userId, star.createdAt)
      events.push({ eventId, type: "project.starred", schemaVersion: 1, subjectId: projectId, actorId: star.userId, starredProjectId: projectId, occurredAt: star.createdAt, state: "processed", attempts: 1, nextAttemptAt: star.createdAt, seedBatch: SEED })
      if (!fresh(star.createdAt)) continue
      const groupKey = starGroupKey(recipientId, projectId)
      const last = starGroups.get(groupKey)
      if (last && star.createdAt - last.lastOccurredAt <= REFERENCE_GROUP_WINDOW_MS) {
        last.eventIds.push(eventId); last.actorIds.push(star.userId); last.count = last.actorIds.length
        last.lastOccurredAt = star.createdAt; last.updatedAt = star.createdAt; last.expiresAt = notificationExpiry(star.createdAt); last.readAt = readAtFor(star.createdAt)
        continue
      }
      const item = { recipientId, dedupeKey: `${eventId}:${recipientId}`, groupKey, type: "project.starred", category: "project_star", starredProjectId: projectId, actorIds: [star.userId], eventIds: [eventId], count: 1, firstOccurredAt: star.createdAt, lastOccurredAt: star.createdAt, readAt: readAtFor(star.createdAt), createdAt: star.createdAt, updatedAt: star.createdAt, expiresAt: notificationExpiry(star.createdAt), seedBatch: SEED }
      starGroups.set(groupKey, item); inbox.push(item)
    }

    // ---------- Proposals and policy acceptances ----------
    const proposalDocs = proposals.map((item) => ({ projectId: projectIds.get(item.project), senderId: owners[item.sender], message: item.message, attachments: [], createdAt: new Date(NOW.getTime() - item.daysAgo * DAY), seedBatch: SEED }))
    const acceptanceDocs = userDocs.flatMap((user) => [["terms", CURRENT_TERMS_VERSION], ["privacy", CURRENT_PRIVACY_VERSION]].map(([documentType, documentVersion]) => ({ userId: String(user._id), documentType, documentVersion, acceptedAt: user.createdAt, method: "signup", seedBatch: SEED })))

    // ---------- Report ----------
    const demoProjects = projectDocs.filter((doc) => doc.demos.length).length
    const ownerCounts = {}
    for (const doc of projectDocs) ownerCounts[names.get(doc.ownerId)] = (ownerCounts[names.get(doc.ownerId)] ?? 0) + 1
    const plan = { users: userDocs.length, projects: projectDocs.length, demoProjects, demoImages: demoFiles.length, versions: versionDocs.length, submissions: submissionDocs.length, confirmations: confirmationDocs.length, reads: reads.length, stars: stars.length, saves: saves.length, events: events.length, notifications: inbox.length, proposals: proposalDocs.length, acceptances: acceptanceDocs.length, ownerCounts, minAbstractWords: Math.min(...projects.map((p) => words(p.abstract))) }
    if (errors.length) { console.error(errors.join("\n")); throw new Error("Seed data failed validation; nothing was written.") }
    if (demoProjects / projectDocs.length < 0.3) throw new Error("Fewer than 30% of projects have demos")
    console.log(JSON.stringify(plan, null, 1))
    if (!apply) { console.log("Dry run only. Nothing was written."); return }

    // ---------- Upload demo images to the R2 dev bucket ----------
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3")
    const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env
    if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) throw new Error("R2 is not configured")
    let sharp = null
    try { sharp = (await import("sharp")).default } catch {}
    const s3 = new S3Client({ region: "auto", endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`, credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY } })
    try {
      for (const demo of demoFiles) {
        let body = readFileSync(demo.file)
        if (sharp) body = await sharp(body, { limitInputPixels: 16_000_000, failOn: "error" }).rotate().jpeg({ quality: 86 }).toBuffer()
        if (body.byteLength > 5 * 1024 * 1024) throw new Error(`${demo.name} is larger than 5 MB`)
        await s3.send(new PutObjectCommand({ Bucket: R2_BUCKET_NAME, Key: demo.key, Body: body, ContentType: "image/jpeg" }))
        demo.bytes = body.byteLength
      }
    } finally { s3.destroy() }
    if (manifestPath) writeFileSync(manifestPath, JSON.stringify({ seedBatch: SEED, createdAt: new Date().toISOString(), bucket: R2_BUCKET_NAME, demos: demoFiles.map(({ project, name, key, bytes }) => ({ project, name, key, bytes })), projects: projectDocs.map((doc) => ({ id: doc._id.toHexString(), title: doc.title })) }, null, 1))

    // ---------- Clear everything except accounts, then insert ----------
    const all = (await db.listCollections({}, { nameOnly: true }).toArray()).map((item) => item.name).filter((name) => !name.startsWith("system."))
    const cleared = {}
    for (const name of all.filter((name) => !KEEP.includes(name)).sort()) cleared[name] = (await db.collection(name).deleteMany({})).deletedCount
    console.log("cleared", JSON.stringify(cleared))
    const insert = async (name, docs) => { if (docs.length) await db.collection(name).insertMany(docs) ; return docs.length }
    const inserted = {
      user: await insert("user", userDocs),
      userPolicyAcceptances: await insert("userPolicyAcceptances", acceptanceDocs),
      projects: await insert("projects", projectDocs),
      projectVersions: await insert("projectVersions", versionDocs),
      projectSubmissions: await insert("projectSubmissions", submissionDocs),
      projectPublicationConfirmations: await insert("projectPublicationConfirmations", confirmationDocs),
      projectViews: await insert("projectViews", reads),
      projectStars: await insert("projectStars", stars),
      projectSaves: await insert("projectSaves", saves),
      notificationEvents: await insert("notificationEvents", events),
      notifications: await insert("notifications", inbox),
      projectProposals: await insert("projectProposals", proposalDocs),
    }
    // Indexes the app normally creates lazily.
    await db.collection("projects").createIndex({ ownerId: 1, createdAt: -1 })
    await db.collection("projects").createIndex({ createdAt: -1 })
    await db.collection("projects").createIndex({ referenceProjectIds: 1 })
    await db.collection("projectSubmissions").createIndex({ status: 1, submittedAt: 1 })
    console.log("inserted", JSON.stringify(inserted))
  } finally { await client.close() }
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1 })
