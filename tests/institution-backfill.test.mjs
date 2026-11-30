import assert from "node:assert/strict"
import { test } from "node:test"
import { ObjectId } from "mongodb"
import { backfillInstitutions, institutionUpdate, loadContext, resolveInstitution } from "../scripts/backfill-institutions.mjs"

const context = await loadContext()

function memoryDb(collections) {
  const writes = []
  const matches = (doc, filter) => Object.entries(filter).every(([path, condition]) => {
    const value = path.split(".").reduce((item, part) => item?.[part], doc)
    if (condition && typeof condition === "object" && !(condition instanceof ObjectId)) {
      if ("$exists" in condition && (value !== undefined) !== condition.$exists) return false
      if ("$in" in condition && !condition.$in.includes(value)) return false
      if ("$type" in condition && typeof value !== condition.$type) return false
      if ("$ne" in condition && value === condition.$ne) return false
      return true
    }
    return condition instanceof ObjectId ? condition.equals(value) : value === condition
  })
  return {
    writes,
    collection: (name) => ({
      find: (filter) => ({ async *[Symbol.asyncIterator]() { for (const doc of collections[name] ?? []) if (matches(doc, filter)) yield structuredClone(doc) } }),
      updateOne: async (filter, update) => {
        const doc = (collections[name] ?? []).find((item) => matches(item, filter))
        if (!doc) return { modifiedCount: 0 }
        writes.push({ name, filter, update })
        for (const [path, value] of Object.entries(update.$set)) {
          const parts = path.split(".")
          const target = parts.slice(0, -1).reduce((item, part) => item[part], doc)
          target[parts.at(-1)] = value
        }
        return { modifiedCount: 1 }
      },
    }),
  }
}

test("old flat-directory names resolve to the institution and campus they were grouped into", () => {
  const argao = resolveInstitution("Cebu Technological University-Argao Campus", context)
  assert.equal(argao.kind, "campus")
  assert.equal(argao.institutionId, "ched-7-7025-68cd25da899d")
  assert.equal(argao.campusId, "ched-7-7031-3ad3096828b6")
  assert.equal(argao.institution, "Cebu Technological University")
  assert.equal(resolveInstitution("HEI Name 1", context).kind, "removed")
  assert.equal(resolveInstitution("Totally Unknown Learning Center of Nowhere", context).kind, "unmatched")
  const plain = resolveInstitution("cebu technological university", context)
  assert.equal(plain.kind, "institution")
  assert.equal(plain.needsCampus, true)
})

test("typed campuses are written only with --typed-campus", () => {
  const typed = { kind: "typed", institutionId: "ched-1", institution: "A College", campus: "Annex" }
  assert.deepEqual(institutionUpdate(typed), { institution: "A College", institutionId: "ched-1" })
  assert.deepEqual(institutionUpdate(typed, { typedCampus: true }), { institution: "A College", institutionId: "ched-1", campusId: null, campus: "Annex", campusCustom: true })
  assert.equal(institutionUpdate({ kind: "ambiguous" }), null)
  assert.equal(institutionUpdate({ kind: "removed" }), null)
})

test("a dry run reports without writing; apply writes projects and open submissions only", async () => {
  const project = { _id: new ObjectId(), institution: "Cebu Technological University-Argao Campus" }
  const linked = { _id: new ObjectId(), institution: "Mapúa University", institutionId: "ched-x" }
  const unknown = { _id: new ObjectId(), institution: "HEI Name 1" }
  const pending = { _id: new ObjectId(), status: "pending", snapshot: { institution: "Cebu Technological University-Argao Campus" } }
  const approved = { _id: new ObjectId(), status: "approved", snapshot: { institution: "Cebu Technological University-Argao Campus" } }
  const data = { projects: [project, linked, unknown], projectSubmissions: [pending, approved] }
  const db = memoryDb(data)
  const dry = await backfillInstitutions(db, context)
  assert.equal(db.writes.length, 0)
  assert.equal(dry.projects.scanned, 2)
  assert.equal(dry.projects.campus, 1)
  assert.equal(dry.projects.removed, 1)
  assert.equal(dry.submissions.scanned, 1)
  assert.deepEqual(dry.unresolved, [{ name: "HEI Name 1", kind: "removed", count: 1 }])
  const applied = await backfillInstitutions(db, context, { apply: true })
  assert.equal(applied.projects.written, 1)
  assert.equal(applied.submissions.written, 1)
  assert.equal(data.projects[0].institutionId, "ched-7-7025-68cd25da899d")
  assert.equal(data.projects[0].campus, "Argao")
  assert.equal(data.projectSubmissions[0].snapshot.campusId, "ched-7-7031-3ad3096828b6")
  assert.equal(data.projectSubmissions[1].snapshot.institutionId, undefined)
  assert.equal(data.projects[2].institutionId, undefined)
  const again = await backfillInstitutions(db, context, { apply: true })
  assert.equal(again.projects.scanned, 1)
  assert.equal(again.projects.written, 0)
})

test("a project saved under the short Ateneo name now resolves through the renamed directory entry", () => {
  const ateneo = resolveInstitution("Ateneo de Manila University", context)
  assert.equal(ateneo.kind, "institution")
  assert.equal(ateneo.institution, "Ateneo de Manila University")
  assert.equal(ateneo.needsCampus, false)
})

test("old Philippine Women's University names resolve to the grouped campuses", () => {
  const qc = resolveInstitution("The Philippine Womens University, Quezon City", context)
  assert.equal(qc.kind, "campus")
  assert.equal(qc.institutionId, "ched-13-13150-bded7b37f826")
  assert.equal(qc.campus, "Quezon City")
  assert.equal(resolveInstitution("Philippine Women`s University Career Development and Continuing Education Center-Bataan", context).campusId, "ched-3-3230-fa9b6ef56a81")
})
