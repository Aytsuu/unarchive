// Adds directory references (institutionId, campusId) to projects and open submissions that only
// have a free-text institution name. Dry run by default: it prints what would change. Pass --apply
// to write to the configured local database, and --typed-campus to also keep a campus named after
// the institution ("Name - Fairview") as a typed campus when the directory does not list it.
import { MongoClient } from "mongodb"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { validateLocalTarget } from "./reset-auth.mjs"

const OPEN_SUBMISSIONS = ["pending", "changes_requested"]

/**
 * How one stored name maps to the directory.
 * `context`: { index: Map<id, institution>, legacyByName: Map<key, target[]>, key(name), match(name, list), list }.
 * Result kinds: "campus" (institution + listed campus), "institution" (institution only; a campus
 * may still be needed), "typed" (institution + campus the directory does not list), "removed",
 * "ambiguous", "unmatched".
 */
export function resolveInstitution(name, context) {
  const { index, legacyByName, key, match, list } = context
  const targets = legacyByName.get(key(name)) ?? []
  if (targets.length) {
    const live = targets.filter((target) => target.institutionId && index.has(target.institutionId))
    if (!live.length) return { kind: targets.some((target) => target.removed) ? "removed" : "unmatched", reason: targets.find((target) => target.removed)?.removed }
    const institutionIds = new Set(live.map((target) => target.institutionId))
    if (institutionIds.size > 1) return { kind: "ambiguous", candidates: [...institutionIds] }
    const institution = index.get(live[0].institutionId)
    const campuses = institution.campuses && institution.campuses.length > 1 ? institution.campuses : []
    const campusIds = new Set(live.map((target) => target.campusId))
    if (campuses.length && campusIds.size === 1) {
      const campus = campuses.find((item) => item.id === live[0].campusId)
      if (campus) return { kind: "campus", institutionId: institution.id, institution: institution.name, campusId: campus.id, campus: campus.name }
    }
    return { kind: "institution", institutionId: institution.id, institution: institution.name, needsCampus: campuses.length > 0 }
  }
  const matched = match(name, list)
  if (!matched) return { kind: "unmatched" }
  const institution = index.get(matched.institutionId)
  const needsCampus = Boolean(institution?.campuses && institution.campuses.length > 1)
  if (matched.campusCustom) return { kind: "typed", institutionId: matched.institutionId, institution: matched.institution, campus: matched.campus }
  if (matched.campusId) return { kind: "campus", institutionId: matched.institutionId, institution: matched.institution, campusId: matched.campusId, campus: matched.campus }
  return { kind: "institution", institutionId: matched.institutionId, institution: matched.institution, needsCampus }
}

/** The fields to set for a resolution, or null when nothing should be written. */
export function institutionUpdate(resolution, { typedCampus = false } = {}) {
  if (resolution.kind === "campus") return { institution: resolution.institution, institutionId: resolution.institutionId, campusId: resolution.campusId, campus: resolution.campus }
  if (resolution.kind === "institution") return { institution: resolution.institution, institutionId: resolution.institutionId }
  if (resolution.kind === "typed") {
    return typedCampus
      ? { institution: resolution.institution, institutionId: resolution.institutionId, campusId: null, campus: resolution.campus, campusCustom: true }
      : { institution: resolution.institution, institutionId: resolution.institutionId }
  }
  return null
}

function emptyCounts() {
  return { scanned: 0, campus: 0, institution: 0, needsCampus: 0, typed: 0, removed: 0, ambiguous: 0, unmatched: 0, written: 0 }
}

/**
 * Scans projects and open submissions without an institutionId. Writes only when `apply` is true,
 * and only if the stored name is unchanged since it was read.
 */
export async function backfillInstitutions(db, context, { apply = false, typedCampus = false, report = () => {} } = {}) {
  const summary = { projects: emptyCounts(), submissions: emptyCounts(), unresolved: new Map() }
  const sources = [
    { name: "projects", collection: "projects", field: "institution", prefix: "", filter: { institutionId: { $exists: false }, institution: { $type: "string", $ne: "" } } },
    { name: "submissions", collection: "projectSubmissions", field: "snapshot.institution", prefix: "snapshot.", filter: { status: { $in: OPEN_SUBMISSIONS }, "snapshot.institutionId": { $exists: false }, "snapshot.institution": { $type: "string", $ne: "" } } },
  ]
  for (const source of sources) {
    const counts = summary[source.name]
    const collection = db.collection(source.collection)
    const cursor = collection.find(source.filter, { projection: { [source.field]: 1 }, sort: { _id: 1 }, batchSize: 100 })
    for await (const record of cursor) {
      const name = source.prefix ? record.snapshot?.institution : record.institution
      if (typeof name !== "string" || !name.trim()) continue
      counts.scanned++
      const resolution = resolveInstitution(name, context)
      counts[resolution.kind]++
      if (resolution.needsCampus) counts.needsCampus++
      if (["removed", "ambiguous", "unmatched"].includes(resolution.kind)) {
        const entry = summary.unresolved.get(name) ?? { name, kind: resolution.kind, count: 0 }
        entry.count++
        summary.unresolved.set(name, entry)
      }
      const update = institutionUpdate(resolution, { typedCampus })
      report({ collection: source.name, id: record._id.toString(), name, resolution, update })
      if (!apply || !update) continue
      const set = Object.fromEntries(Object.entries(update).map(([field, value]) => [`${source.prefix}${field}`, value]))
      const result = await collection.updateOne({ _id: record._id, [source.field]: name, [`${source.prefix}institutionId`]: { $exists: false } }, { $set: set })
      counts.written += result.modifiedCount ?? 0
    }
  }
  return { ...summary, unresolved: [...summary.unresolved.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)) }
}

export async function loadContext() {
  const [{ comparisonKey }, store, { matchInstitution }] = await Promise.all([
    import(new URL("../apps/web/lib/institutions/catalog.ts", import.meta.url).href),
    import(new URL("../apps/web/lib/institutions/catalog-store.ts", import.meta.url).href),
    import(new URL("../apps/web/lib/institutions/match.ts", import.meta.url).href),
  ])
  const index = store.institutionCatalog()
  return { index, legacyByName: store.legacyTargetsByName(), key: comparisonKey, match: matchInstitution, list: [...index.values()] }
}

function printSummary(result, apply) {
  for (const name of ["projects", "submissions"]) {
    const c = result[name]
    console.log(`${name}: scanned ${c.scanned}; with campus ${c.campus}; institution only ${c.institution} (campus still needed ${c.needsCampus}); typed campus ${c.typed}; removed ${c.removed}; ambiguous ${c.ambiguous}; unmatched ${c.unmatched}${apply ? `; written ${c.written}` : ""}`)
  }
  if (result.unresolved.length) {
    console.log("Unresolved names (left unchanged):")
    for (const entry of result.unresolved.slice(0, 50)) console.log(`  ${entry.count}x [${entry.kind}] ${entry.name}`)
    if (result.unresolved.length > 50) console.log(`  ...and ${result.unresolved.length - 50} more`)
  }
}

async function main() {
  const uri = process.env.MONGODB_URI
  const name = process.env.MONGODB_DB_NAME
  validateLocalTarget(uri, name)
  const apply = process.argv.includes("--apply")
  const typedCampus = process.argv.includes("--typed-campus")
  const context = await loadContext()
  const client = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 })
  try {
    await client.connect()
    const result = await backfillInstitutions(client.db(name), context, { apply, typedCampus })
    console.log(apply ? "Applied institution references." : "Dry run only; nothing was written. Pass --apply to write to the configured local database.")
    printSummary(result, apply)
  } finally { await client.close() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => { console.error("Institution backfill failed:", error.message); process.exitCode = 1 })
}
