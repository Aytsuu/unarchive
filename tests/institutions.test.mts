import assert from "node:assert/strict"
import { test } from "node:test"
import { formatInstitution, institutionFields } from "../packages/domain/institutions.mjs"
import { institutionMatch, listingMatch } from "../apps/web/lib/projects/listing-params.mjs"
const catalogModule = await import(new URL("../apps/web/lib/institutions/catalog.ts", import.meta.url).href)
const { campusSelectionError, indexInstitutions, initialInstitutionValue, institutionPayload, parseInstitutionCatalog, recordedCampuses } = catalogModule
const { parseInstitution, parseProject } = await import(new URL("../apps/web/lib/projects/validation.ts", import.meta.url).href)
const { namesForInstitutionIds, parseLegacyMapping } = await import(new URL("../apps/web/lib/institutions/catalog-store.ts", import.meta.url).href)
const { matchInstitution } = await import(new URL("../apps/web/lib/institutions/match.ts", import.meta.url).href)

const list = parseInstitutionCatalog([
  { id: "ched-07-1", name: "Cebu Technological University", campuses: [
    { id: "ched-07-1", name: "Main", region: "Region VII" },
    { id: "ched-07-2", name: "Danao", region: "Region VII" },
    { id: "ched-07-3", name: "Argao", region: "Region VII" },
  ] },
  { id: "ched-13-9", name: "Mapúa University", region: "NCR" },
  { id: "ched-03-5", name: "Holy Cross College", region: "Region III" },
  { id: "ched-04-6", name: "Holy Cross College", region: "Region IV-A" },
])
const index = indexInstitutions(list)
const catalog = () => index
const consents = { permission: true, contributorsPermission: true, detailsAccurate: true, universityIp: true }

test("institution and campus display joins with an em dash; citations use a comma and drop Main", () => {
  assert.equal(formatInstitution({ institution: "Cebu Technological University", campus: "Danao" }), "Cebu Technological University — Danao")
  assert.equal(formatInstitution({ institution: "Mapúa University" }), "Mapúa University")
  assert.equal(formatInstitution({ institution: "", campus: "Danao" }), "")
  assert.equal(formatInstitution({ institution: "Cebu Technological University", campus: "Danao" }, { citation: true }), "Cebu Technological University, Danao")
  assert.equal(formatInstitution({ institution: "Cebu Technological University", campus: "Main" }, { citation: true }), "Cebu Technological University")
  assert.equal(formatInstitution(null), "")
})

test("institution fields copy a listed or typed campus and drop malformed values", () => {
  assert.deepEqual(institutionFields({ institutionId: "ched-07-1", campusId: "ched-07-2", campus: "Danao" }), { institutionId: "ched-07-1", campusId: "ched-07-2", campus: "Danao" })
  assert.deepEqual(institutionFields({ institutionId: "ched-07-1", campusId: null, campus: "Bogo Annex", campusCustom: true }), { institutionId: "ched-07-1", campusId: null, campus: "Bogo Annex", campusCustom: true })
  assert.deepEqual(institutionFields({ institutionId: "ched-07-1", campus: "Bogo Annex" }), { institutionId: "ched-07-1" })
  assert.deepEqual(institutionFields({ campusId: "ched-07-2", campus: "Danao" }), {})
  assert.deepEqual(institutionFields(undefined), {})
})

test("only institutions with more than one recorded campus get a campus field", () => {
  assert.equal(recordedCampuses(index.get("ched-07-1")).length, 3)
  assert.equal(recordedCampuses(index.get("ched-13-9")).length, 0)
  assert.equal(campusSelectionError({ institution: "Mapúa University", institutionId: "ched-13-9" }, index.get("ched-13-9")), null)
  assert.match(campusSelectionError({ institution: "Cebu Technological University", institutionId: "ched-07-1" }, index.get("ched-07-1")) ?? "", /Choose a campus/)
  assert.equal(campusSelectionError({ institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: "ched-07-2" }, index.get("ched-07-1")), null)
  assert.match(campusSelectionError({ institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: null, campus: " ", campusCustom: true }, index.get("ched-07-1")) ?? "", /Enter the campus name/)
  assert.equal(campusSelectionError({ institution: "Free text college" }, undefined), null)
})

test("form payloads and prefill keep typed campuses and reopen campuses that left the directory", () => {
  assert.deepEqual(institutionPayload({ institution: " Free text college " }), { institution: "Free text college" })
  assert.deepEqual(institutionPayload({ institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: null, campus: " Bogo  Annex ", campusCustom: true }), { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: null, campus: "Bogo Annex", campusCustom: true })
  assert.deepEqual(initialInstitutionValue({ institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: "ched-07-2", campus: "Danao" }, index), { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: "ched-07-2", campus: "Danao" })
  assert.deepEqual(initialInstitutionValue({ institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: "ched-07-99", campus: "Old Annex" }, index), { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: null, campus: "Old Annex", campusCustom: true, staleCampus: true })
  assert.deepEqual(initialInstitutionValue({ institution: "Gone College", institutionId: "ched-99-1" }, index), { institution: "Gone College" })
  assert.deepEqual(initialInstitutionValue({ institution: "Legacy name" }, index), { institution: "Legacy name" })
})

test("the server takes names from the directory and requires a campus only when one is recorded", () => {
  assert.deepEqual(parseInstitution({ institution: "anything", institutionId: "ched-13-9" }, catalog), { institution: "Mapúa University", institutionId: "ched-13-9" })
  assert.deepEqual(parseInstitution({ institution: " Free text college " }, catalog), { institution: "Free text college" })
  assert.deepEqual(parseInstitution({ institution: "x", institutionId: "ched-07-1", campusId: "ched-07-2" }, catalog), { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: "ched-07-2", campus: "Danao" })
  assert.deepEqual(parseInstitution({ institution: "x", institutionId: "ched-07-1", campusId: null, campus: "  Bogo   Annex ", campusCustom: true }, catalog), { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: null, campus: "Bogo Annex", campusCustom: true })
  // A typed name that is in the list becomes that campus.
  assert.deepEqual(parseInstitution({ institution: "x", institutionId: "ched-07-1", campusId: null, campus: "danao", campusCustom: true }, catalog), { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: "ched-07-2", campus: "Danao" })
  const rejects = [
    { institution: "x", institutionId: "ched-07-1" },
    { institution: "x", institutionId: "ched-07-1", campusId: "ched-13-9" },
    { institution: "x", institutionId: "ched-07-1", campusId: "ched-07-2", campusCustom: true },
    { institution: "x", institutionId: "ched-07-1", campusId: null, campus: "B", campusCustom: true },
    { institution: "x", institutionId: "ched-07-1", campusId: null, campus: "1234", campusCustom: true },
    { institution: "x", institutionId: "ched-07-1", campusId: null, campus: "North — South", campusCustom: true },
    { institution: "x", institutionId: "ched-07-1", campusId: null, campus: "Cebu Technological University", campusCustom: true },
    { institution: "x", institutionId: "ched-07-1", campusId: null, campus: "a".repeat(121), campusCustom: true },
    { institution: "x", institutionId: "ched-07-1", campusCustom: false },
    { institution: "x", institutionId: "ched-13-9", campusId: "ched-13-9" },
    { institution: "x", institutionId: "ched-13-9", campus: "Annex", campusCustom: true, campusId: null },
    { institution: "x", campus: "Annex", campusCustom: true, campusId: null },
    { institution: "x", institutionId: "ched-99-1" },
    { institution: "x", institutionId: "not-an-id" },
  ]
  for (const input of rejects) assert.throws(() => parseInstitution(input, catalog), undefined, JSON.stringify(input))
})

test("parseProject stores the directory reference after the institution name", () => {
  const project = parseProject({ title: "T", institution: "x", institutionId: "ched-07-1", campusId: "ched-07-3", consents }, { institutions: catalog })
  assert.equal(project.institution, "Cebu Technological University")
  assert.equal(project.institutionId, "ched-07-1")
  assert.equal(project.campusId, "ched-07-3")
  assert.equal(project.campus, "Argao")
  assert.throws(() => parseProject({ title: "T", institution: "x", institutionId: "ched-07-1", consents }, { institutions: catalog }))
})

test("the institution filter matches ids, old links by name, and pre-backfill records by their old names", () => {
  assert.deepEqual(institutionMatch(["ched-07-1"]), { institutionId: { $in: ["ched-07-1"] } })
  assert.deepEqual(institutionMatch(["Mapúa University"]), { institution: { $in: ["Mapúa University"] } })
  assert.deepEqual(institutionMatch(["ched-07-1"], ["Cebu Technological University", "Cebu Technological University-Danao Campus"]), { $or: [
    { institutionId: { $in: ["ched-07-1"] } },
    { institutionId: { $exists: false }, institution: { $in: ["Cebu Technological University", "Cebu Technological University-Danao Campus"] } },
  ] })
  assert.equal(institutionMatch([]), null)
  assert.ok(JSON.stringify(listingMatch({ institutions: ["ched-07-1"], institutionNames: ["Old"] })).includes("\"$exists\":false"))
})

test("names for chosen institutions include the directory name and old flat-directory names", () => {
  const targets = parseLegacyMapping({
    "ched-07-1": { institutionId: "ched-07-1", campusId: "ched-07-1", oldName: "Cebu Technological University-Main Campus" },
    "ched-07-2": { institutionId: "ched-07-1", campusId: "ched-07-2", oldName: "Cebu Technological University-Danao Campus" },
    "ched-10-1": { institutionId: null, campusId: null, oldName: "HEI Name 1", removed: "placeholder" },
  })
  assert.equal(targets[2].removed, "placeholder")
  assert.deepEqual(namesForInstitutionIds(["ched-07-1"], index, targets).sort(), ["Cebu Technological University", "Cebu Technological University-Danao Campus", "Cebu Technological University-Main Campus"])
  assert.deepEqual(namesForInstitutionIds(["ched-99-9"], index, targets), [])
})

test("manuscript text picks the institution, a listed campus, or a typed campus only when unambiguous", () => {
  assert.deepEqual(matchInstitution("Mapua University", list), { institution: "Mapúa University", institutionId: "ched-13-9" })
  assert.deepEqual(matchInstitution("Cebu Technological University - Danao Campus", list), { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: "ched-07-2", campus: "Danao" })
  assert.deepEqual(matchInstitution("Cebu Technological University, Bogo Annex", list), { institution: "Cebu Technological University", institutionId: "ched-07-1", campusId: null, campus: "Bogo Annex", campusCustom: true })
  assert.equal(matchInstitution("Holy Cross College", list), null)
  assert.equal(matchInstitution("Mapúa University - Makati", list), null)
  assert.equal(matchInstitution("", list), null)
})
