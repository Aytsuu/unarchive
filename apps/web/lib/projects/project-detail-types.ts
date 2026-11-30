import type { CitationInput } from "@/lib/projects/citation"
import type { RelatedProjectCard } from "@/lib/projects/related-projects"

// Shared by the server prefetch (lib/projects/detail.ts) and the client queries, so both build the
// same cache keys and payload shapes. Keep this file free of server-only imports.

export type ProjectCounts = { reads: number; stars: number }

export type PublicProjectContent = {
  status: "ok"
  id: string
  title: string
  abstract?: string
  topics?: string[]
  institution?: string
  /** Campus label, or the typed name for a campus that is not in the directory. */
  campus?: string
  dateStarted?: string
  dateEnded?: string
  contributors?: string[]
  links?: string[]
  references: RelatedProjectCard[]
  citedBy: RelatedProjectCard[]
  demoCount: number
  date: { label: string; iso: string } | null
  citation: CitationInput
  demoBase?: string
  archivedSnapshot?: { publishedAt: string }
  historical: boolean
}

export type PublicProject = PublicProjectContent & {
  counts: ProjectCounts
  /** Set while the page shows list-card data before the full project arrives. */
  partial?: true
}
export type WithdrawnProject = { status: "withdrawn"; id: string }
export type MissingProject = { status: "missing"; id: string }
export type ProjectDetailData = PublicProject | WithdrawnProject

export type ProjectMetricsData = ProjectCounts & { starred: boolean; saved: boolean; isOwner: boolean; signedIn: boolean }

// Public project content changes only when the owner edits or withdraws it, and those paths update the
// client cache directly, so a minute of client freshness is safe.
export const PROJECT_DETAIL_STALE_MS = 60_000
export const PROJECT_DETAIL_GC_MS = 30 * 60_000
export const PROJECT_METRICS_STALE_MS = 30_000

export function isProjectId(id: string) {
  return /^[a-f\d]{24}$/i.test(id)
}

export function projectQueryKey(id: string, version?: number) {
  return ["project", id.toLowerCase(), version ?? "latest"] as const
}

export function projectMetricsQueryKey(scope: string, id: string) {
  return ["project-metrics", scope, id.toLowerCase()] as const
}

export function projectTag(id: string) {
  return `project:${id.toLowerCase()}`
}

export function projectCountsTag(id: string) {
  return `project-counts:${id.toLowerCase()}`
}

export function readsLabel(reads: number) {
  return `${reads} ${reads === 1 ? "read" : "reads"}`
}

export function starsLabel(stars: number) {
  return `${stars} ${stars === 1 ? "star" : "stars"}`
}
