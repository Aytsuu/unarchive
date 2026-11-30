// Server-side copy of the institution directory: the same files the browser and the cleaning
// script use. Imported only by route handlers, server components and scripts. The JSON is imported
// statically so the bundler ships it with the server code (no runtime file reads, nothing to add
// to output file tracing).
import catalogJson from "../../public/data/philippine-institutions.json" with { type: "json" }
import idMappingJson from "./data/institution-id-mapping.json" with { type: "json" }
import { comparisonKey, indexInstitutions, initialInstitutionValue, parseInstitutionCatalog, type InstitutionIndex } from "./catalog.ts"

/** Where an old flat-directory record went: its institution and campus, or removed (null ids). */
export type LegacyTarget = { oldId: string; institutionId: string | null; campusId: string | null; oldName: string; removed?: string }

let catalog: InstitutionIndex | undefined
let legacyTargets: LegacyTarget[] | undefined

export function institutionCatalog(): InstitutionIndex {
  catalog ??= indexInstitutions(parseInstitutionCatalog(catalogJson as unknown))
  return catalog
}

export function parseLegacyMapping(data: unknown): LegacyTarget[] {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid institution id mapping")
  return Object.entries(data as Record<string, Record<string, unknown>>).flatMap(([oldId, entry]) => {
    if (!entry || typeof entry !== "object" || typeof entry.oldName !== "string") return []
    const institutionId = typeof entry.institutionId === "string" ? entry.institutionId : null
    const campusId = typeof entry.campusId === "string" ? entry.campusId : null
    return [{ oldId, institutionId, campusId, oldName: entry.oldName, ...(typeof entry.removed === "string" ? { removed: entry.removed } : {}) }]
  })
}

export function legacyInstitutionTargets(): LegacyTarget[] {
  legacyTargets ??= parseLegacyMapping(idMappingJson as unknown)
  return legacyTargets
}

/**
 * Stored institution names that mean this institution: its directory name plus every old
 * flat-directory name grouped into it. Used to keep projects saved before the backfill visible
 * in the institution filter.
 */
export function namesForInstitutionIds(ids: readonly string[], index: InstitutionIndex = institutionCatalog(), targets: readonly LegacyTarget[] = legacyInstitutionTargets()): string[] {
  const wanted = new Set(ids)
  const names = new Set<string>()
  for (const id of wanted) {
    const entry = index.get(id)
    if (entry) names.add(entry.name)
  }
  for (const target of targets) if (target.institutionId && wanted.has(target.institutionId)) names.add(target.oldName)
  return [...names]
}

/** Old names grouped by comparison key, for matching stored free text to the directory. */
export function legacyTargetsByName(targets: readonly LegacyTarget[] = legacyInstitutionTargets()): Map<string, LegacyTarget[]> {
  const byName = new Map<string, LegacyTarget[]>()
  for (const target of targets) {
    const key = comparisonKey(target.oldName)
    byName.set(key, [...(byName.get(key) ?? []), target])
  }
  return byName
}

/** Form prefill for a stored record, checked against the current directory when it can be read. */
export function storedInstitutionValue(record: Parameters<typeof initialInstitutionValue>[0]) {
  let index: InstitutionIndex | undefined
  try { index = institutionCatalog() } catch { index = undefined }
  const { staleCampus, ...value } = initialInstitutionValue(record, index)
  return { institution: value, staleCampus: Boolean(staleCampus) }
}
