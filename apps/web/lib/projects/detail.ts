import "server-only"
import { ObjectId } from "mongodb"
import { cacheLife, cacheTag } from "next/cache"
import { dehydrate, QueryClient } from "@tanstack/react-query"
import { db } from "@/lib/mongodb"
import { canonicalProjectUrl } from "@/lib/projects/citation-url"
import { formatInstitution } from "@unarchive/domain/institutions"
import { PROJECT_LIST_TAG } from "@/lib/projects/listing"
import { loadCitedByProjectCards, loadRelatedProjectCards, relatedProjectIds } from "@/lib/projects/related-projects"
import { isProjectId, projectCountsTag, projectQueryKey, projectTag, type MissingProject, type ProjectCounts, type ProjectDetailData, type PublicProjectContent, type WithdrawnProject } from "@/lib/projects/project-detail-types"
import type { ProjectSnapshot, ProjectVersion, VersionableProject } from "@/lib/projects/versions"

export type LoadedProject = PublicProjectContent | WithdrawnProject | MissingProject

function validVersion(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
}

// Everything here is the same for every visitor: no session, no ownership, no per-user metrics.
// Those come from /api/projects/[id]/metrics on the client.
async function loadPublicProject(rawId: string, requestedVersion?: number): Promise<LoadedProject> {
  const id = rawId.toLowerCase()
  if (!isProjectId(id) || (requestedVersion !== undefined && !validVersion(requestedVersion))) return { status: "missing", id }
  const projectId = new ObjectId(id)
  const project = await db.collection<VersionableProject>("projects").findOne({ _id: projectId }, { projection: { title: 1, abstract: 1, topics: 1, institution: 1, campus: 1, dateStarted: 1, dateEnded: 1, projectType: 1, referenceProjectIds: 1, contributors: 1, links: 1, demos: 1, createdAt: 1, currentVersion: 1, withdrawnAt: 1 }, maxTimeMS: 3000 })
  if (!project) return { status: "missing", id }
  if (project.withdrawnAt) return { status: "withdrawn", id }
  const latestVersion = project.currentVersion
  if (latestVersion != null && !validVersion(latestVersion)) throw new Error("Invalid current project version")
  const selected = requestedVersion ?? latestVersion ?? undefined
  const version = selected === undefined ? null : await db.collection<ProjectVersion>("projectVersions").findOne({ projectId, version: selected }, { projection: { version: 1, kind: 1, capturedAt: 1, snapshot: 1 }, maxTimeMS: 3000 })
  if (selected !== undefined && !version) {
    if (requestedVersion !== undefined) return { status: "missing", id }
    throw new Error("Current project snapshot is missing")
  }
  const snapshot: ProjectSnapshot = version?.snapshot ?? { title: project.title, abstract: project.abstract, topics: project.topics, institution: project.institution, campus: project.campus, dateStarted: project.dateStarted, dateEnded: project.dateEnded, projectType: project.projectType, referenceProjectIds: project.referenceProjectIds, contributors: project.contributors, links: project.links, demos: project.demos ?? [], createdAt: project.createdAt }
  const [references, citedBy] = await Promise.all([
    loadRelatedProjectCards(db, relatedProjectIds(snapshot)),
    loadCitedByProjectCards(db, id),
  ])
  const date = snapshot.createdAt instanceof Date && !Number.isNaN(snapshot.createdAt.getTime()) ? { label: new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(snapshot.createdAt), iso: snapshot.createdAt.toISOString() } : null
  const year = snapshot.dateEnded && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(snapshot.dateEnded) ? snapshot.dateEnded.slice(0, 4) : ""
  const historical = requestedVersion !== undefined && validVersion(latestVersion) && requestedVersion !== latestVersion
  return {
    status: "ok", id, title: snapshot.title, abstract: snapshot.abstract, topics: snapshot.topics, institution: snapshot.institution, campus: snapshot.campus, dateStarted: snapshot.dateStarted, dateEnded: snapshot.dateEnded, contributors: snapshot.contributors, links: snapshot.links, references, citedBy, demoCount: snapshot.demos.length, date, historical,
    ...(version ? { demoBase: `/api/projects/${id}/versions/${version.version}/demos` } : {}),
    ...(historical && version ? { archivedSnapshot: { publishedAt: version.capturedAt.toISOString() } } : {}),
    citation: { title: snapshot.title, authors: snapshot.contributors ?? [], completionYear: year, institution: formatInstitution(snapshot, { citation: true }), projectType: snapshot.projectType === "thesis" ? "Thesis" : "", url: canonicalProjectUrl(process.env.BETTER_AUTH_URL ?? "", id, version?.version), ...(version ? { version: version.version } : {}) },
  }
}

async function loadCounts(rawId: string): Promise<ProjectCounts> {
  if (!isProjectId(rawId)) return { reads: 0, stars: 0 }
  const projectId = new ObjectId(rawId.toLowerCase())
  // The collection keeps its original name; only the API and UI call these "reads".
  const [reads, stars] = await Promise.all([
    db.collection("projectViews").countDocuments({ projectId }, { maxTimeMS: 3000 }),
    db.collection("projectStars").countDocuments({ projectId }, { maxTimeMS: 3000 }),
  ])
  return { reads, stars }
}

/** Public project content. Invalidated by edits, withdrawals and moderation through the project and listing tags. */
export async function getPublicProject(id: string, requestedVersion?: number): Promise<LoadedProject> {
  "use cache"
  cacheLife({ stale: 30, revalidate: 300, expire: 3600 })
  cacheTag(projectTag(id), PROJECT_LIST_TAG)
  return loadPublicProject(id, requestedVersion)
}

/** Public counts, used as a placeholder until the live per-visitor metrics load. */
export async function getPublicCounts(id: string): Promise<ProjectCounts> {
  "use cache"
  cacheLife({ stale: 15, revalidate: 60, expire: 300 })
  cacheTag(projectCountsTag(id))
  return loadCounts(id)
}

/**
 * The React Query state the page hydrates from. Built inside the cache so the timestamps React Query
 * records are part of the cached result rather than a request-time clock read during prerendering.
 */
export async function getProjectDetailState(id: string, requestedVersion?: number) {
  "use cache"
  cacheLife({ stale: 15, revalidate: 60, expire: 3600 })
  cacheTag(projectTag(id), projectCountsTag(id), PROJECT_LIST_TAG)
  const project = await loadPublicProject(id, requestedVersion)
  if (project.status === "missing") return { status: "missing" as const, title: null, abstract: null, state: null }
  const data: ProjectDetailData = project.status === "ok" ? { ...project, counts: await loadCounts(id) } : project
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectQueryKey(id, requestedVersion), data)
  return { status: data.status, title: data.status === "ok" ? data.title : null, abstract: data.status === "ok" ? data.abstract ?? null : null, state: dehydrate(queryClient) }
}

export async function projectMetadata(id: string, requestedVersion?: number) {
  const project = await getPublicProject(id, requestedVersion)
  if (project.status === "missing") return { title: "Project not found | Unarchive" }
  if (project.status === "withdrawn") return { title: "Project withdrawn | Unarchive", robots: { index: false } }
  const title = requestedVersion === undefined ? project.title : `${project.title} (version ${requestedVersion})`
  const description = project.abstract?.replace(/\s+/g, " ").trim().slice(0, 200) || undefined
  return { title: `${title} | Unarchive`, ...(description ? { description } : {}), ...(project.historical ? { robots: { index: false } } : {}) }
}
