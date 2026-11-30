export const LISTING_SORTS = Object.freeze(["az", "stars-desc", "reads-desc", "stars-asc", "reads-asc", "recent", "oldest"])

// Sort values from before "views" was renamed to "reads". Accepted for one release so saved links keep working.
export const LEGACY_LISTING_SORTS = Object.freeze({ "views-desc": "reads-desc", "views-asc": "reads-asc" })

/** @param {unknown} value @returns {string} a supported sort value, or "" */
export function normalizeListingSort(value) {
  if (typeof value !== "string") return ""
  const sort = Object.hasOwn(LEGACY_LISTING_SORTS, value) ? LEGACY_LISTING_SORTS[/** @type {keyof typeof LEGACY_LISTING_SORTS} */ (value)] : value
  return LISTING_SORTS.includes(sort) ? sort : ""
}

export const LISTING_SORT_OPTIONS = Object.freeze([
  { value: "az", label: "A-Z" },
  { value: "stars-desc", label: "Highest stars" },
  { value: "reads-desc", label: "Highest reads" },
  { value: "stars-asc", label: "Lowest stars" },
  { value: "reads-asc", label: "Lowest reads" },
  { value: "recent", label: "Most recent" },
  { value: "oldest", label: "Oldest" },
])

function parseYear(value) {
  return typeof value === "string" && /^(?!0000)\d{4}$/.test(value) ? Number(value) : null
}

export function listingSortNeedsMetrics(sort) {
  const value = normalizeListingSort(sort)
  return value === "stars-desc" || value === "stars-asc" || value === "reads-desc" || value === "reads-asc"
}

/** @param {string} [sort] @returns {{ [key: string]: 1 | -1 }} */
export function listingSortSpec(sort) {
  sort = normalizeListingSort(sort)
  if (sort === "az") return { title: 1, _id: 1 }
  if (sort === "oldest") return { createdAt: 1, _id: 1 }
  if (sort === "stars-desc") return { _starCount: -1, createdAt: -1, _id: -1 }
  if (sort === "stars-asc") return { _starCount: 1, createdAt: -1, _id: -1 }
  if (sort === "reads-desc") return { _readCount: -1, createdAt: -1, _id: -1 }
  if (sort === "reads-asc") return { _readCount: 1, createdAt: -1, _id: -1 }
  return { createdAt: -1, _id: -1 }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/** Directory institution ids look like `ched-13-13329-8c55e3f4ceac`; anything else is a stored name. */
export const INSTITUTION_ID_PARAM = /^ched-[A-Za-z0-9_-]{1,80}$/

/**
 * Institution filter: `institutions` holds directory ids (the advanced filter) or plain names (older
 * links, matched on the stored name as before). An id matches every campus of the institution.
 * `institutionNames` are the stored names that mean the chosen ids (the directory name and the old
 * flat-directory names); they only match projects without an institutionId, so records saved before
 * the backfill still show up without pulling in another institution that shares the name.
 * @param {string[]} [institutions]
 * @param {string[]} [institutionNames]
 */
export function institutionMatch(institutions = [], institutionNames = []) {
  const ids = [...new Set(institutions.filter((value) => INSTITUTION_ID_PARAM.test(value)))]
  const plain = [...new Set(institutions.filter((value) => !INSTITUTION_ID_PARAM.test(value)))]
  const legacy = [...new Set(institutionNames)].filter((name) => !plain.includes(name))
  const clauses = []
  if (ids.length) clauses.push({ institutionId: { $in: ids } })
  if (plain.length) clauses.push({ institution: { $in: plain } })
  if (ids.length && legacy.length) clauses.push({ institutionId: { $exists: false }, institution: { $in: legacy } })
  if (!clauses.length) return null
  return clauses.length === 1 ? clauses[0] : { $or: clauses }
}

/** @param {{ search?: string, topic?: string, yearFrom?: number | null, yearTo?: number | null, institutions?: string[], institutionNames?: string[] }} filters */
export function listingMatch({ search, topic, yearFrom, yearTo, institutions = [], institutionNames = [] }) {
  const filter = { withdrawnAt: { $exists: false } }
  const clauses = []
  if (search) clauses.push({ title: { $regex: escapeRegex(search), $options: "i" } })
  if (topic) clauses.push({ topics: topic })
  const institutionClause = institutionMatch(institutions, institutionNames)
  if (institutionClause) clauses.push(institutionClause)
  if (yearFrom != null || yearTo != null) {
    const yearExpr = [{ $regexMatch: { input: { $ifNull: ["$dateEnded", ""] }, regex: /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/ } }]
    if (yearFrom != null) yearExpr.push({ $gte: [{ $toInt: { $substrBytes: ["$dateEnded", 0, 4] } }, yearFrom] })
    if (yearTo != null) yearExpr.push({ $lte: [{ $toInt: { $substrBytes: ["$dateEnded", 0, 4] } }, yearTo] })
    clauses.push({ $expr: { $and: yearExpr } })
  }
  if (clauses.length) filter.$and = clauses
  return filter
}

export function parseListingParams(params) {
  const search = (params.get("q") ?? "").trim().slice(0, 100)
  const size = Number(params.get("size"))
  const pageSize = [3, 6, 9, 12].includes(size) ? size : 3
  const rawPage = params.get("page") ?? "1"
  const parsedPage = /^\d+$/.test(rawPage) ? Number(rawPage) : 1
  const page = Number.isSafeInteger(parsedPage) ? Math.max(1, parsedPage) : 1
  const sort = normalizeListingSort(params.get("sort") ?? "")
  const yearFrom = parseYear(params.get("from"))
  const yearTo = parseYear(params.get("to"))
  const inverted = yearFrom !== null && yearTo !== null && yearFrom > yearTo
  const institutions = [...new Set(params.getAll("institution").map((value) => value.trim().slice(0, 200)).filter(Boolean))].slice(0, 20)
  return { search, page, pageSize, sort, yearFrom: inverted ? null : yearFrom, yearTo: inverted ? null : yearTo, institutions }
}
