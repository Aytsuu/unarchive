// Shared institution helpers for the web app, the moderator app, the domain layer and scripts.

/** Separator between an institution and its campus in cards, detail pages and moderation. */
export const CAMPUS_SEPARATOR = " — "

/**
 * "ABE International Business College — Commonwealth". Citations use "Institution, Campus" and
 * leave out the Main campus.
 * @param {{ institution?: unknown, campus?: unknown } | null | undefined} record
 * @param {{ citation?: boolean }} [options]
 * @returns {string}
 */
export function formatInstitution(record, options = {}) {
  const institution = typeof record?.institution === "string" ? record.institution.trim() : ""
  const campus = typeof record?.campus === "string" ? record.campus.trim() : ""
  if (!institution) return ""
  if (!campus) return institution
  if (options.citation) return /^main\b/i.test(campus) ? institution : `${institution}, ${campus}`
  return `${institution}${CAMPUS_SEPARATOR}${campus}`
}

/**
 * The directory reference stored beside the institution name: institutionId, campusId, campus and
 * campusCustom. A typed campus ("Not in the options") is campusId null + campus + campusCustom true.
 * Anything malformed is dropped, so copies between submissions, projects and versions stay clean.
 * @param {Record<string, unknown> | null | undefined} source
 * @returns {{ institutionId?: string, campusId?: string | null, campus?: string, campusCustom?: true }}
 */
export function institutionFields(source) {
  /** @type {{ institutionId?: string, campusId?: string | null, campus?: string, campusCustom?: true }} */
  const fields = {}
  if (typeof source?.institutionId !== "string" || !source.institutionId) return fields
  fields.institutionId = source.institutionId
  const campus = typeof source.campus === "string" ? source.campus.trim() : ""
  if (typeof source.campusId === "string" && source.campusId) {
    fields.campusId = source.campusId
    if (campus) fields.campus = campus
  } else if (source.campusCustom === true && campus) {
    fields.campusId = null
    fields.campus = campus
    fields.campusCustom = true
  }
  return fields
}
