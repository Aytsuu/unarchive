// Institution directory shape and the campus rules shared by the publish forms and the server.
// The directory lists one entry per institution; only institutions with more than one recorded
// campus carry a `campuses` array, and only those get a campus field in the forms.

export type Campus = { id: string; name: string; region: string }
export type Institution = { id: string; name: string; region?: string; campuses?: Campus[] }
export type InstitutionIndex = ReadonlyMap<string, Institution>

/** What the forms hold and send. A typed campus is campusId null + campus + campusCustom true. */
export type InstitutionValue = {
  institution: string
  institutionId?: string
  campusId?: string | null
  campus?: string
  campusCustom?: boolean
}

export const INSTITUTION_NAME_MAX = 200
export const CAMPUS_NAME_MIN = 2
export const CAMPUS_NAME_MAX = 120
export const INSTITUTION_ID_PATTERN = /^ched-[A-Za-z0-9_-]{1,80}$/
/** Select value for "Not in the options". */
export const CUSTOM_CAMPUS = "__custom__"

export const emptyInstitutionValue: InstitutionValue = { institution: "" }

function isCampus(value: unknown): value is Campus {
  if (!value || typeof value !== "object") return false
  const campus = value as Record<string, unknown>
  return typeof campus.id === "string" && typeof campus.name === "string" && typeof campus.region === "string"
}

/** Keep well-formed directory entries; a malformed campus list drops the entry. */
export function parseInstitutionCatalog(data: unknown): Institution[] {
  if (!Array.isArray(data)) throw new Error("Invalid institution directory")
  const result: Institution[] = []
  for (const item of data) {
    if (!item || typeof item !== "object") continue
    const entry = item as Record<string, unknown>
    if (typeof entry.id !== "string" || typeof entry.name !== "string") continue
    if (Array.isArray(entry.campuses)) {
      if (!entry.campuses.length || !entry.campuses.every(isCampus)) continue
      result.push({ id: entry.id, name: entry.name, campuses: entry.campuses.map(({ id, name, region }) => ({ id, name, region })) })
    } else if (typeof entry.region === "string") {
      result.push({ id: entry.id, name: entry.name, region: entry.region })
    }
  }
  return result
}

export function indexInstitutions(list: readonly Institution[]): Map<string, Institution> {
  return new Map(list.map((item) => [item.id, item]))
}

/** Campuses offered in the campus select: only when the directory records more than one. */
export function recordedCampuses(institution: Institution | null | undefined): Campus[] {
  return institution?.campuses && institution.campuses.length > 1 ? institution.campuses : []
}

/** The regions an institution's campuses are in, for telling apart institutions that share a name. */
export function institutionRegions(institution: Institution): string[] {
  return institution.campuses ? [...new Set(institution.campuses.map((campus) => campus.region))] : institution.region ? [institution.region] : []
}

export function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim()
}

/** Case-, accent- and punctuation-insensitive comparison key. */
export function comparisonKey(value: string): string {
  return value.normalize("NFKD").replace(/\p{M}+/gu, "").toLocaleLowerCase().replace(/[\p{P}\p{S}]+/gu, " ").replace(/\s+/g, " ").trim()
}

export function findCampusByName(institution: Institution | null | undefined, name: string): Campus | undefined {
  const key = comparisonKey(name)
  if (!key) return undefined
  return recordedCampuses(institution).find((campus) => comparisonKey(campus.name) === key)
}

/** Why a typed campus name is not acceptable, or null when it is. Expects a collapsed name. */
export function customCampusError(name: string, institutionName: string): string | null {
  if (!name) return "Enter the campus name."
  if (name.length < CAMPUS_NAME_MIN || name.length > CAMPUS_NAME_MAX) return `The campus name must be between ${CAMPUS_NAME_MIN} and ${CAMPUS_NAME_MAX} characters.`
  if (!/\p{L}/u.test(name)) return "The campus name must contain letters."
  if (name.includes("—")) return "The campus name cannot contain an em dash (—)."
  if (comparisonKey(name) === comparisonKey(institutionName)) return "Enter the campus name, not the institution name."
  return null
}

/** The required-when-shown rule of the campus select, checked by the forms before submitting. */
export function campusSelectionError(value: InstitutionValue, institution: Institution | null | undefined): string | null {
  if (!value.institutionId || !recordedCampuses(institution).length) return null
  if (typeof value.campusId === "string" && value.campusId) return null
  if (value.campusCustom) return customCampusError(collapseWhitespace(value.campus ?? ""), institution?.name ?? value.institution)
  return "Choose a campus, or choose Not in the options and enter it."
}

/** The fields the forms send to the API. */
export function institutionPayload(value: InstitutionValue): { institution: string; institutionId?: string; campusId?: string | null; campus?: string; campusCustom?: true } {
  const institution = value.institution.trim()
  if (!value.institutionId) return { institution }
  if (typeof value.campusId === "string" && value.campusId) return { institution, institutionId: value.institutionId, campusId: value.campusId }
  if (value.campusCustom) return { institution, institutionId: value.institutionId, campusId: null, campus: collapseWhitespace(value.campus ?? ""), campusCustom: true }
  return { institution, institutionId: value.institutionId }
}

type StoredInstitution = { institution?: unknown; institutionId?: unknown; campusId?: unknown; campus?: unknown; campusCustom?: unknown }

/**
 * Prefill for the revision and edit forms. A typed campus reopens on Not in the options with its
 * name; a campus the directory no longer lists reopens the same way so the stored label is kept.
 */
export function initialInstitutionValue(record: StoredInstitution, catalog?: InstitutionIndex): InstitutionValue & { staleCampus?: boolean } {
  const institution = typeof record.institution === "string" ? record.institution : ""
  if (typeof record.institutionId !== "string" || !record.institutionId) return { institution }
  // An institution that left the directory is kept as its stored name so the record can still be saved.
  if (catalog && !catalog.has(record.institutionId)) return { institution }
  const value: InstitutionValue & { staleCampus?: boolean } = { institution, institutionId: record.institutionId }
  const campus = typeof record.campus === "string" ? record.campus : ""
  if (record.campusCustom === true && campus) return { ...value, campusId: null, campus, campusCustom: true }
  if (typeof record.campusId === "string" && record.campusId) {
    const entry = catalog?.get(record.institutionId)
    if (!entry || recordedCampuses(entry).some((item) => item.id === record.campusId)) return { ...value, campusId: record.campusId, ...(campus ? { campus } : {}) }
    if (campus) return { ...value, campusId: null, campus, campusCustom: true, staleCampus: true }
  }
  return value
}
