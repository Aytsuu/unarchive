import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"

const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"))
const catalog = await read("../apps/web/public/data/philippine-institutions.json")
const mapping = await read("../apps/web/lib/institutions/data/institution-id-mapping.json")
const source = await read("../apps/web/lib/institutions/data/ched-directory.json")

test("directory records retain unique identifiers and have bounded valid institution names", () => {
  assert.ok(catalog.length > 1800)
  assert.equal(new Set(catalog.map((item) => item.id)).size, catalog.length)
  assert.ok(catalog.every((item) => item.name && item.name.length <= 200 && item.id.startsWith("ched-")))
})

test("each institution is one entry: recorded campuses as a list, otherwise a single region", () => {
  const campusIds = new Set()
  for (const item of catalog) {
    if (item.campuses) {
      assert.ok(item.campuses.length > 1, `${item.name} lists a single campus`)
      assert.equal(item.region, undefined)
      assert.ok(item.campuses.some((campus) => campus.id === item.id), `${item.name} id is not one of its campuses`)
      for (const campus of item.campuses) {
        assert.ok(campus.id.startsWith("ched-") && campus.name && campus.region)
        assert.equal(campusIds.has(campus.id), false)
        campusIds.add(campus.id)
      }
      assert.equal(new Set(item.campuses.map((campus) => campus.name.toLowerCase())).size, item.campuses.length, `${item.name} repeats a campus name`)
    } else {
      assert.ok(item.region, `${item.name} has no region`)
    }
  }
})

test("every old directory id maps to its institution and campus, and removed records map to nothing", () => {
  const ids = new Map(catalog.map((item) => [item.id, item]))
  assert.equal(Object.keys(mapping).length, source.length)
  for (const record of source) {
    const target = mapping[record.id]
    assert.ok(target, `${record.id} is not mapped`)
    if (target.removed) {
      assert.equal(target.institutionId, null)
      assert.equal(target.campusId, null)
      continue
    }
    const institution = ids.get(target.institutionId)
    assert.ok(institution, `${record.id} maps to a missing institution`)
    if (institution.campuses) assert.ok(institution.campuses.some((campus) => campus.id === target.campusId))
  }
  const removed = Object.values(mapping).filter((target) => target.removed).map((target) => target.oldName)
  assert.equal(removed.length, 3)
  assert.ok(removed.some((name) => /^hei name/i.test(name)))
  assert.ok(!catalog.some((item) => /^hei name\s*\d*$/i.test(item.name) || item.campuses?.some((campus) => /^defunct$/i.test(campus.name))))
})

test("decided cleanup cases: no brand merges, the Techonolgy typo joins its group", () => {
  const named = (pattern) => catalog.filter((item) => pattern.test(item.name)).map((item) => item.name)
  assert.ok(named(/^AMA /).length >= 4)
  assert.equal(catalog.some((item) => /Techonolgy/.test(item.name)), false)
  const aurora = catalog.find((item) => item.name === "Aurora State College of Technology")
  assert.ok(aurora?.campuses?.some((campus) => /casiguran/i.test(campus.name)))
})

test("trailing city and province suffixes are dropped only when safe", () => {
  const names = new Set(catalog.map((item) => item.name))
  // Dropped: the place is in the record's region and the shorter name is not taken.
  for (const name of ["Ateneo de Manila University", "Philippine School of Business Administration", "Mt. Carmel College of Bocaue", "Franciscan College of the Immaculate Conception"]) assert.ok(names.has(name), name)
  assert.equal(names.has("Ateneo de Manila University, Quezon City"), false)
  // Kept: dropping would make two institutions share a name, or leave a devotional name without its place.
  for (const name of ["La Consolacion College, Pasig", "Saint Joseph College, Maasin, Leyte", "Sto. Tomas College, Danao City"]) assert.ok(names.has(name), name)
  // Kept: the comma part is not a place.
  assert.ok(names.has("Mary Help of Christian College, Salesian Sisters"))
  assert.ok([...names].some((name) => name.startsWith("Camarines Norte School of Law, Arts and Sciences")))
  // The old name still maps to the renamed institution.
  const ateneo = Object.values(mapping).find((target) => target.oldName === "Ateneo de Manila University, Quezon City")
  assert.equal(catalog.find((item) => item.id === ateneo.institutionId)?.name, "Ateneo de Manila University")
})

test("manual groups: Philippine Women's University and its CDCEC each have three campuses", () => {
  const byId = new Map(catalog.map((item) => [item.id, item]))
  const pwu = byId.get("ched-13-13150-bded7b37f826")
  assert.equal(pwu.name, "Philippine Women's University")
  assert.deepEqual(pwu.campuses.map((campus) => [campus.name, campus.id]), [["Baguio City", "ched-14-14047-17b8f9654d1d"], ["Manila", "ched-13-13150-bded7b37f826"], ["Quezon City", "ched-13-13151-1afcfed33c48"]])
  const cdcec = byId.get("ched-3-3232-3d5f71483805")
  assert.equal(cdcec.name, "Philippine Women's University Career Development and Continuing Education Center")
  assert.deepEqual(cdcec.campuses.map((campus) => [campus.name, campus.id]), [["Bataan", "ched-3-3230-fa9b6ef56a81"], ["Sta. Cruz", "ched-4-04338-c7b91af9c5b5"], ["Tarlac", "ched-3-3232-3d5f71483805"]])
  for (const [oldId, institutionId] of [["ched-13-13151-1afcfed33c48", pwu.id], ["ched-14-14047-17b8f9654d1d", pwu.id], ["ched-4-04338-c7b91af9c5b5", cdcec.id], ["ched-3-3230-fa9b6ef56a81", cdcec.id]]) {
    assert.equal(mapping[oldId].institutionId, institutionId)
    assert.equal(mapping[oldId].campusId, oldId)
  }
  assert.equal(catalog.some((item) => /Womens|`/.test(item.name)), false)
})
