/** Find a directory name only when the manuscript identifies it unambiguously. */
export function matchInstitutionName(parsed: string, names: readonly string[]): string | null {
  const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase().replace(/[\p{P}\p{S}]+/gu, " ").replace(/\s+/g, " ").trim()
  const key = normalize(parsed)
  if (!key) return null

  const uniqueMatch = (predicate: (name: string) => boolean) => {
    const matches = [...new Set(names.filter(predicate))]
    return matches.length === 1 ? matches[0] : null
  }
  const exact = uniqueMatch((name) => normalize(name) === key)
  if (exact) return exact
  // A trailing "campus" is optional, but campus identifiers such as Main and
  // Danao remain part of the comparison to avoid merging different campuses.
  const withoutCampus = (value: string) => value.replace(/\s+campus$/, "")
  const campusKey = withoutCampus(key)
  return uniqueMatch((name) => withoutCampus(normalize(name)) === campusKey)
}

type MatchableInstitution = { id: string; name: string; campuses?: { id: string; name: string }[] }
export type InstitutionMatch = { institution: string; institutionId: string; campusId?: string | null; campus?: string; campusCustom?: boolean }

/**
 * Match manuscript text to one directory institution, and to a campus when the text names one.
 * "Cebu Technological University - Danao Campus" picks the Danao campus; a campus the directory
 * does not list ("STI College - Fairview") comes back as a typed campus for the user to confirm.
 * Returns null unless exactly one institution fits.
 */
export function matchInstitution(parsed: string, institutions: readonly MatchableInstitution[]): InstitutionMatch | null {
  // Accent-insensitive, so "Mapua" finds "Mapúa".
  const normalize = (value: string) => value.normalize("NFKD").replace(/\p{M}+/gu, "").toLocaleLowerCase().replace(/[\p{P}\p{S}]+/gu, " ").replace(/\s+/g, " ").trim()
  const withoutCampus = (value: string) => value.replace(/\s+campus$/, "").replace(/^campus\s+/, "")
  const key = withoutCampus(normalize(parsed))
  if (!key) return null
  const results = new Map<string, InstitutionMatch>()
  const add = (match: InstitutionMatch) => results.set(`${match.institutionId}\0${match.campusId ?? ""}\0${match.campus ?? ""}`, match)
  for (const item of institutions) {
    const base = normalize(item.name)
    const campuses = item.campuses && item.campuses.length > 1 ? item.campuses : []
    if (key === base) { add({ institution: item.name, institutionId: item.id }); continue }
    if (!key.startsWith(`${base} `)) continue
    const rest = withoutCampus(key.slice(base.length + 1))
    const campus = campuses.find((candidate) => withoutCampus(normalize(candidate.name)) === rest)
    if (campus) { add({ institution: item.name, institutionId: item.id, campusId: campus.id, campus: campus.name }); continue }
    if (!campuses.length) continue
    // Keep the manuscript's own spelling of the campus after the first separator.
    const split = parsed.split(/\s*[-–—,]\s*|\s+campus\s+/i)
    const typed = split.length > 1 ? split.slice(1).join(" ").replace(/\s+campus$/i, "").replace(/\s+/g, " ").trim() : ""
    if (typed && normalize(split[0]) === base) add({ institution: item.name, institutionId: item.id, campusId: null, campus: typed, campusCustom: true })
  }
  // An exact campus match beats a typed-campus guess for another institution with the same prefix.
  const all = [...results.values()]
  const listed = all.filter((match) => !match.campusCustom)
  const pool = listed.length ? listed : all
  return pool.length === 1 ? pool[0] : null
}
