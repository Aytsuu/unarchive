import { PROJECT_TOPICS } from "../project-topics.mjs"
import { collapseWhitespace, customCampusError, findCampusByName, INSTITUTION_ID_PATTERN, recordedCampuses, type InstitutionIndex } from "../institutions/catalog.ts"
import { institutionCatalog } from "../institutions/catalog-store.ts"

export type ProjectInput = {
  projectType: "thesis"
  title: string
  abstract?: string
  institution: string
  institutionId?: string
  campusId?: string | null
  campus?: string
  campusCustom?: true
  dateStarted?: string
  dateEnded?: string
  topics?: string[]
  referenceProjectIds?: string[]
  links: string[]
  contributors: string[]
  consents: { permission: true; contributorsPermission: true; detailsAccurate: true; universityIp: true }
}

export class ProjectValidationError extends Error {}

function textValue(value: unknown, name: string, max: number, required = false): string {
  if (value === undefined && !required) return ""
  if (typeof value !== "string") throw new ProjectValidationError(`${name} must be text.`)
  const result = value.trim()
  if ((required && !result) || result.length > max) throw new ProjectValidationError(`${name} must be ${required ? "between 1 and" : "at most"} ${max} characters.`)
  return result
}

function textList(value: unknown, name: string, maxCount: number, maxLength: number): string[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > maxCount) throw new ProjectValidationError(`${name} must have at most ${maxCount} entries.`)
  return value.map((item) => textValue(item, name, maxLength)).filter(Boolean)
}

type InstitutionInput = Pick<ProjectInput, "institution" | "institutionId" | "campusId" | "campus" | "campusCustom">

/**
 * Directory institutions are stored by id with the directory's own name. An institution with
 * recorded campuses needs a campus from the list, or campusId null + campusCustom + a typed name
 * ("Not in the options"). Free-text institutions and single-campus institutions take no campus.
 */
export function parseInstitution(data: Record<string, unknown>, catalog: () => InstitutionIndex = institutionCatalog): InstitutionInput {
  const institution = textValue(data.institution, "Institution", 200)
  const campusGiven = (data.campusId !== undefined && data.campusId !== null) || data.campusCustom !== undefined || (data.campus !== undefined && data.campus !== "")
  if (data.institutionId === undefined || data.institutionId === null || data.institutionId === "") {
    if (campusGiven) throw new ProjectValidationError("Choose an institution from the list to add a campus.")
    return { institution }
  }
  if (typeof data.institutionId !== "string" || !INSTITUTION_ID_PATTERN.test(data.institutionId)) throw new ProjectValidationError("Choose a valid institution.")
  const entry = catalog().get(data.institutionId)
  if (!entry) throw new ProjectValidationError("Choose an institution from the list.")
  const base = { institution: entry.name, institutionId: entry.id }
  const campuses = recordedCampuses(entry)
  if (!campuses.length) {
    if (campusGiven) throw new ProjectValidationError(`${entry.name} has no campuses to choose from.`)
    return base
  }
  if (data.campusCustom !== undefined && data.campusCustom !== true) throw new ProjectValidationError("Choose a valid campus.")
  if (typeof data.campusId === "string") {
    if (data.campusCustom === true) throw new ProjectValidationError("Choose a campus from the list or enter one that is not in the options, not both.")
    const campus = campuses.find((item) => item.id === data.campusId)
    if (!campus) throw new ProjectValidationError(`Choose a campus of ${entry.name}.`)
    return { ...base, campusId: campus.id, campus: campus.name }
  }
  if (data.campusCustom === true && (data.campusId === null || data.campusId === undefined)) {
    if (typeof data.campus !== "string") throw new ProjectValidationError("Enter the campus name.")
    const name = collapseWhitespace(data.campus)
    const error = customCampusError(name, entry.name)
    if (error) throw new ProjectValidationError(error)
    const listed = findCampusByName(entry, name)
    if (listed) return { ...base, campusId: listed.id, campus: listed.name }
    return { ...base, campusId: null, campus: name, campusCustom: true }
  }
  throw new ProjectValidationError("Choose a campus, or choose Not in the options and enter it.")
}

function projectMonth(value: unknown, name: string): string {
  const result = textValue(value, name, 7)
  if (result && (!/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(result) || result.startsWith("0000-"))) {
    throw new ProjectValidationError(`${name} must be a valid month and year.`)
  }
  return result
}

function referenceIds(value: unknown): string[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > 20 || value.some((id) => typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id))) {
    throw new ProjectValidationError("Choose up to 20 valid reference projects.")
  }
  return [...new Set(value.map((id: string) => id.toLowerCase()))]
}

export function parseProject(value: unknown, options: { institutions?: () => InstitutionIndex } = {}): ProjectInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ProjectValidationError("Invalid project details.")
  const data = value as Record<string, unknown>
  if (data.projectType !== undefined && data.projectType !== "thesis") throw new ProjectValidationError("Choose a valid project type.")
  const projectType = "thesis" as const
  const title = textValue(data.title, "Title", 200, true)
  const abstract = textValue(data.abstract, "Abstract", 10000)
  const { institution, ...institutionRef } = parseInstitution(data, options.institutions)
  const dateStarted = projectMonth(data.dateStarted, "Date started")
  const dateEnded = projectMonth(data.dateEnded, "Date ended")
  if (dateStarted && dateEnded && dateEnded < dateStarted) throw new ProjectValidationError("Date ended cannot be before date started.")
  const links = textList(data.links, "Links", 20, 2048)
  const contributors = textList(data.contributors, "Contributors", 50, 200)
  const topics = textList(data.topics, "Topics", PROJECT_TOPICS.length, 200)
  if (topics.some((topic) => !PROJECT_TOPICS.includes(topic))) throw new ProjectValidationError("Choose valid topics.")
  const uniqueTopics = [...new Set(topics)]
  const referenceProjectIds = referenceIds(data.referenceProjectIds)
  for (const link of links) {
    let parsed: URL
    try { parsed = new URL(link) } catch { throw new ProjectValidationError("Links must be valid HTTP or HTTPS URLs.") }
    if (!(["http:", "https:"].includes(parsed.protocol)) || parsed.username || parsed.password) {
      throw new ProjectValidationError("Links must be valid HTTP or HTTPS URLs without credentials.")
    }
  }
  const consents = data.consents
  if (!consents || typeof consents !== "object" || Array.isArray(consents) || !("permission" in consents) || !("contributorsPermission" in consents) || !("detailsAccurate" in consents) || !("universityIp" in consents) || consents.permission !== true || consents.contributorsPermission !== true || consents.detailsAccurate !== true || consents.universityIp !== true) {
    throw new ProjectValidationError("Please confirm all consents before publishing.")
  }
  return { projectType, title, institution, ...institutionRef, links, contributors, consents: { permission: true, contributorsPermission: true, detailsAccurate: true, universityIp: true }, ...(abstract ? { abstract } : {}), ...(dateStarted ? { dateStarted } : {}), ...(dateEnded ? { dateEnded } : {}), ...(uniqueTopics.length ? { topics: uniqueTopics } : {}), ...(referenceProjectIds.length ? { referenceProjectIds } : {}) }
}
