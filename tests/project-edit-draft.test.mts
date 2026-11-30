import assert from "node:assert/strict"
import { test } from "node:test"
const { prepareProjectEdit } = await import(new URL("../apps/web/lib/projects/edit-draft.ts", import.meta.url).href)

test("project edits trim values without dropping ordered authors, references, or topic assignments", () => {
  const draft = { title: "  Final title  ", abstract: " Abstract ", institution: { institution: " Campus " }, dateStarted: "2023-04", dateEnded: "2024-05", topics: ["AI & Data Science"], links: [{ value: " https://example.org " }, { value: " " }], contributors: [{ value: " Rivera, A. " }, { value: " Santos, B. " }], references: [{ id: "abcdef0123456789abcdef01" }] }
  assert.deepEqual(prepareProjectEdit(draft), { title: "Final title", abstract: "Abstract", institution: "Campus", projectType: "thesis", dateStarted: "2023-04", dateEnded: "2024-05", topics: ["AI & Data Science"], links: ["https://example.org"], contributors: ["Rivera, A.", "Santos, B."], referenceProjectIds: ["abcdef0123456789abcdef01"] })
})

test("empty editable fields remain explicit and no image keys or consents are sent", () => {
  const draft = { title: "A", abstract: "", institution: { institution: "" }, dateStarted: "", dateEnded: "", topics: [], links: [], contributors: [], references: [] }
  const payload = prepareProjectEdit(draft)
  assert.deepEqual(payload.referenceProjectIds, [])
  assert.equal("demos" in payload, false)
  assert.equal("consents" in payload, false)
})

test("project edits send the directory institution with its listed or typed campus", () => {
  const base = { title: "A", abstract: "", dateStarted: "", dateEnded: "", topics: [], links: [], contributors: [], references: [] }
  const listed = prepareProjectEdit({ ...base, institution: { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: "ched-07-2", campus: "Danao" } })
  assert.equal(listed.institution, "Cebu Technological University")
  assert.equal(listed.institutionId, "ched-07-1")
  assert.equal(listed.campusId, "ched-07-2")
  assert.equal("campus" in listed, false)
  const typed = prepareProjectEdit({ ...base, institution: { institution: "STI College", institutionId: "ched-13-1", campusId: null, campus: "  Fairview   Annex ", campusCustom: true } })
  assert.equal(typed.campusId, null)
  assert.equal(typed.campus, "Fairview Annex")
  assert.equal(typed.campusCustom, true)
})
