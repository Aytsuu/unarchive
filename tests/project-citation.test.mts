import assert from "node:assert/strict"
import { test } from "node:test"
const { createCitation, citationAuthors, parseCitationAuthor } = await import(new URL("../apps/web/lib/projects/citation.ts", import.meta.url).href)

const complete = { abstract: "A summary of the work.", publishedAt: "2026-11-13T10:20:30.000Z", title: "Campus resource hub", authors: ["Rivera, A.", "Santos, S."], completionYear: "2024", institution: "Example University", projectType: "Thesis", url: "https://unarchive.example/projects/123" }

test("formats complete citation components", () => {
  assert.deepEqual(createCitation(complete), {
    ok: true,
    beforeTitle: "Rivera, A. & Santos, S. (2024). ",
    title: "Campus resource hub",
    afterTitle: ". Unarchive. https://unarchive.example/projects/123",
    text: "Rivera, A. & Santos, S. (2024). Campus resource hub. Unarchive. https://unarchive.example/projects/123",
  })
})

test("single author: Surname, I. (year)", () => {
  const result = createCitation({ ...complete, authors: ["John Doe"], completionYear: "2026" })
  assert.equal(result.ok, true)
  assert.equal(result.beforeTitle, "Doe, J. (2026). ")
})

test("two authors: joined with & and no comma, sorted by surname", () => {
  const result = createCitation({ ...complete, authors: ["John Doe", "Carla Brown"], completionYear: "2026" })
  assert.equal(result.beforeTitle, "Brown, C. & Doe, J. (2026). ")
})

test("three or more authors: commas and a comma before &, sorted by surname", () => {
  const result = createCitation({ ...complete, authors: ["John Doe", "Carla Brown", "Sam Anerwan"], completionYear: "2026" })
  assert.equal(result.beforeTitle, "Anerwan, S., Brown, C., & Doe, J. (2026). ")
})

test("sorting ignores case and accents and breaks ties by initial, keeping entry order last", () => {
  assert.deepEqual(citationAuthors(["Zoe Ábalos", "ana abad", "Ben Abalos", "Carl Santos", "Andrea Santos"]), ["abad, A.", "Abalos, B.", "Ábalos, Z.", "Santos, A.", "Santos, C."])
  assert.deepEqual(citationAuthors(["Ana Cruz", "Ana Cruz"]), ["Cruz, A.", "Cruz, A."])
})

test("Filipino surname particles stay with the surname and sort by the full surname", () => {
  assert.equal(parseCitationAuthor("Joshua Dela Cruz").text, "Dela Cruz, J.")
  assert.equal(parseCitationAuthor("Maria de la Cruz").text, "de la Cruz, M.")
  assert.equal(parseCitationAuthor("Pedro Delos Santos").text, "Delos Santos, P.")
  assert.equal(parseCitationAuthor("Juan San Juan").text, "San Juan, J.")
  assert.equal(parseCitationAuthor("Rosa Sta. Maria").text, "Sta. Maria, R.")
  assert.equal(parseCitationAuthor("Luis del Rosario").text, "del Rosario, L.")
  assert.deepEqual(citationAuthors(["Ana Reyes", "Joshua Dela Cruz", "Carlo Cruz"]), ["Cruz, C.", "Dela Cruz, J.", "Reyes, A."])
})

test("multi-part given names use the first initial; titles, roles and suffixes are handled", () => {
  assert.equal(parseCitationAuthor("Maria Isabel Lim").text, "Lim, M.")
  assert.equal(parseCitationAuthor("Ma. Kristina Abellana").text, "Abellana, M.")
  assert.equal(parseCitationAuthor("Dr. Ernesto P. Lansangan (Adviser)").text, "Lansangan, E.")
  assert.equal(parseCitationAuthor("Engr. Liza Abedin").text, "Abedin, L.")
  assert.equal(parseCitationAuthor("Noel Jr. Bacus").text, "Bacus, N., Jr.")
  assert.equal(parseCitationAuthor("Jose Rizal III").text, "Rizal, J., III")
  assert.equal(parseCitationAuthor("ángel reyes").text, "reyes, Á.")
})

test("names already written as Surname, Given are kept and initialised", () => {
  assert.equal(parseCitationAuthor("Rivera, Ana Marie").text, "Rivera, A.")
  assert.equal(parseCitationAuthor("Dela Cruz, J.").text, "Dela Cruz, J.")
  assert.equal(parseCitationAuthor("Bacus, Noel Jr.").text, "Bacus, N., Jr.")
})

test("a one-word name is cited as written; blank names are ignored", () => {
  assert.deepEqual(citationAuthors(["Madonna", "  ", ""]), ["Madonna"])
})

test("lists first nineteen and the last of twenty-one or more authors", () => {
  const authors = Array.from({ length: 21 }, (_, index) => `Given Fam${String(21 - index).padStart(2, "0")}`)
  const result = createCitation({ ...complete, authors })
  assert.equal(result.ok, true)
  assert.ok(result.beforeTitle.startsWith("Fam01, G., Fam02, G.,"))
  assert.ok(result.beforeTitle.includes("Fam19, G., … Fam21, G. (2024)"))
  assert.equal(result.beforeTitle.includes("Fam20"), false)
})

test("refuses missing or invalid citation metadata without inventing values", () => {
  const result = createCitation({ ...complete, authors: [], title: "", institution: "", completionYear: "", projectType: "", url: "https://user:pass@example.com/path" })
  assert.deepEqual(result, { ok: false, missing: ["title", "authors", "completion year"] })
  assert.equal(createCitation({ ...complete, completionYear: "2024-05" }).ok, false)
  const unsafeUrl = createCitation({ ...complete, url: "javascript:alert(1)" })
  assert.equal(unsafeUrl.ok, true)
  assert.ok(!unsafeUrl.text.includes("javascript:"))
})

test("citation does not require an abstract, publication date, institution, project type or URL", () => {
  const result = createCitation({ ...complete, abstract: "", publishedAt: "", institution: "", projectType: "", url: "" })
  assert.equal(result.ok, true)
  assert.equal(result.text, "Rivera, A. & Santos, S. (2024). Campus resource hub. Unarchive.")
  assert.ok(!result.text.includes("Thesis"), "do not invent a thesis description for an unconfirmed project")
})

test("citation keeps version identity in the URL rather than a title parenthetical", () => {
  const result = createCitation({ ...complete, version: 2, url: "https://unarchive.example/projects/abcdef0123456789abcdef01/v/2" })
  assert.equal(result.ok, true)
  assert.equal(result.text, "Rivera, A. & Santos, S. (2024). Campus resource hub. Unarchive. https://unarchive.example/projects/abcdef0123456789abcdef01/v/2")
  assert.equal(result.text.includes("(Version 2)"), false)
  const invalid = createCitation({ ...complete, version: 0 })
  assert.equal(invalid.ok, true)
  assert.equal(invalid.text.includes("Version 0"), false)
})
