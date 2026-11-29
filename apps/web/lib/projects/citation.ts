export type CitationInput = {
  title: string
  authors: string[]
  completionYear: string
  institution?: string
  projectType?: string
  url?: string
  version?: number
}

export type CitationResult =
  | { ok: true; beforeTitle: string; title: string; afterTitle: string; text: string }
  | { ok: false; missing: string[] }

export type CitationAuthor = { surname: string; initial: string; suffix: string; text: string }

// Contributors are stored as free text ("Maria Isabel Lim", "Joshua Dela Cruz", or already "Rivera, A.").
// "Surname, Given" is taken as written. Otherwise the last word is the surname, together with any surname
// particles directly before it ("Dela Cruz", "de la Cruz", "Delos Santos", "San Juan", "Sta. Maria").
// Leading titles (Dr., Engr., Prof., ...) and a trailing role in parentheses ("(Adviser)") are dropped,
// generational suffixes are kept after the initial as APA does ("Bacus, N., Jr."), and only the first
// given name contributes an initial ("Maria Isabel Lim" -> "Lim, M.").
const TITLES = new Set(["dr", "dra", "engr", "prof", "atty", "arch", "mr", "mrs", "ms", "rev", "fr", "hon", "sir"])
const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv"])
const PARTICLES = new Set(["de", "del", "dela", "della", "delos", "des", "di", "da", "das", "do", "dos", "du", "la", "las", "los", "le", "san", "santa", "santo", "sta", "sto", "van", "von", "der", "den", "ter", "y"])

const bare = (word: string) => word.toLocaleLowerCase().replace(/\.$/, "")
const comparable = (value: string) => value.normalize("NFKD").replace(/\p{M}+/gu, "").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()

function initialOf(given: string[]): string {
  for (const word of given) {
    const letter = word.match(/\p{L}/u)?.[0]
    if (letter) return `${letter.toLocaleUpperCase()}.`
  }
  return ""
}

function formatSuffix(word: string): string {
  const key = bare(word)
  return key === "jr" || key === "sr" ? `${key[0].toUpperCase()}${key[1]}.` : key.toUpperCase()
}

export function parseCitationAuthor(name: string): CitationAuthor | null {
  const cleaned = name.replace(/\s*\([^)]*\)\s*$/, "").replace(/\s+/g, " ").trim()
  if (!cleaned) return null
  let surnameWords: string[]
  let given: string[]
  let suffix = ""
  const takeSuffix = (words: string[], keepFirst: boolean) => words.filter((word, index) => {
    if ((keepFirst && index === 0) || !SUFFIXES.has(bare(word)) || suffix) return true
    suffix = formatSuffix(word)
    return false
  })
  const comma = cleaned.indexOf(",")
  if (comma > 0) {
    surnameWords = cleaned.slice(0, comma).trim().split(" ").filter(Boolean)
    given = takeSuffix(cleaned.slice(comma + 1).replace(/,/g, " ").trim().split(" ").filter(Boolean), false)
  } else {
    let words = cleaned.split(" ")
    while (words.length > 1 && TITLES.has(bare(words[0]))) words.shift()
    if (words.length > 2) words = takeSuffix(words, true)
    surnameWords = [words.pop() as string]
    given = words
    while (given.length > 1 && PARTICLES.has(bare(given.at(-1) as string))) surnameWords.unshift(given.pop() as string)
  }
  given = given.filter((word) => !TITLES.has(bare(word)))
  const surname = surnameWords.join(" ")
  if (!surname) return null
  const initial = initialOf(given)
  const text = initial ? `${surname}, ${initial}${suffix ? `, ${suffix}` : ""}` : surname
  return { surname, initial, suffix, text }
}

/** Authors as "Surname, I.", sorted by surname (case- and accent-insensitive), ties by initial. */
export function citationAuthors(authors: string[]): string[] {
  return authors
    .map(parseCitationAuthor)
    .filter((author): author is CitationAuthor => author !== null)
    .map((author, index) => ({ author, index, surname: comparable(author.surname), initial: comparable(author.initial) }))
    .sort((a, b) => (a.surname < b.surname ? -1 : a.surname > b.surname ? 1 : a.initial < b.initial ? -1 : a.initial > b.initial ? 1 : a.index - b.index))
    .map(({ author }) => author.text)
}

function authorList(authors: string[]): string {
  if (authors.length === 1) return authors[0]
  if (authors.length === 2) return `${authors[0]} & ${authors[1]}`
  if (authors.length > 20) return `${authors.slice(0, 19).join(", ")}, … ${authors.at(-1)}`
  return `${authors.slice(0, -1).join(", ")}, & ${authors.at(-1)}`
}

function publicUrl(value: string): string | null {
  try {
    const url = new URL(value)
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

export function createCitation(input: CitationInput): CitationResult {
  const title = input.title.trim()
  const authors = citationAuthors(input.authors)
  const year = input.completionYear.trim()
  const url = publicUrl(input.url?.trim() ?? "")
  const missing: string[] = []
  if (!title) missing.push("title")
  if (!authors.length) missing.push("authors")
  if (!/^(?!0000)\d{4}$/.test(year)) missing.push("completion year")
  if (missing.length) return { ok: false, missing }
  const beforeTitle = `${authorList(authors)} (${year}). `
  const afterTitle = `. Unarchive.${url ? ` ${url}` : ""}`
  return { ok: true, beforeTitle, title, afterTitle, text: `${beforeTitle}${title}${afterTitle}` }
}
