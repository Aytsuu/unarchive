// Deprecated: the pre-cache server-rendered project page, kept for one release as a rollback.
// app/projects/[id]/page.tsx now renders ProjectDetailClient from lib/projects/detail.ts.
import Link from "next/link"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { ObjectId } from "mongodb"
import { auth } from "@/lib/auth"
import { db } from "@/lib/mongodb"
import { moderationHrefFor } from "@/lib/moderation/href"
import { canonicalProjectUrl } from "@/lib/projects/citation-url"
import { formatInstitution } from "@unarchive/domain/institutions"
import { loadCitedByProjectCards, loadRelatedProjectCards, relatedProjectIds } from "@/lib/projects/related-projects"
import type { ProjectSnapshot, ProjectVersion, VersionableProject } from "@/lib/projects/versions"
import { ProjectDetailView } from "@/components/projects/project-detail-view"

function validVersion(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
}

export async function ProjectPageContent({ id, requestedVersion }: { id: string; requestedVersion?: number }) {
  if (!/^[a-f\d]{24}$/i.test(id) || (requestedVersion !== undefined && !validVersion(requestedVersion))) notFound()
  const projectId = new ObjectId(id)
  const [requestHeaders, project] = await Promise.all([
    headers(),
    db.collection<VersionableProject>("projects").findOne({ _id: projectId }, { projection: { title: 1, abstract: 1, topics: 1, institution: 1, campus: 1, dateStarted: 1, dateEnded: 1, projectType: 1, referenceProjectIds: 1, contributors: 1, links: 1, demos: 1, createdAt: 1, ownerId: 1, currentVersion: 1, withdrawnAt: 1 }, maxTimeMS: 3000 }),
  ])
  if (!project) notFound()
  if (project.withdrawnAt) return <main className="mx-auto max-w-3xl px-5 py-20"><h1 className="text-2xl font-medium">Project withdrawn</h1><p className="mt-3 text-muted-foreground">This project and its versions are no longer publicly available.</p><Link href="/home" className="mt-6 inline-block text-primary underline">Back to home</Link></main>
  const session = await auth.api.getSession({ headers: requestHeaders })
  const moderationHref = await moderationHrefFor(session?.user?.id)
  const latestVersion = project.currentVersion
  if (latestVersion != null && !validVersion(latestVersion)) throw new Error("Invalid current project version")
  const selected = requestedVersion ?? latestVersion ?? undefined
  const version = selected === undefined ? null : await db.collection<ProjectVersion>("projectVersions").findOne({ projectId, version: selected }, { projection: { version: 1, kind: 1, capturedAt: 1, snapshot: 1 }, maxTimeMS: 3000 })
  if (selected !== undefined && !version) {
    if (requestedVersion !== undefined) notFound()
    throw new Error("Current project snapshot is missing")
  }
  const snapshot: ProjectSnapshot = version?.snapshot ?? { title: project.title, abstract: project.abstract, topics: project.topics, institution: project.institution, campus: project.campus, dateStarted: project.dateStarted, dateEnded: project.dateEnded, projectType: project.projectType, referenceProjectIds: project.referenceProjectIds, contributors: project.contributors, links: project.links, demos: project.demos ?? [], createdAt: project.createdAt }
  const [counts, references, citedBy] = await Promise.all([
    Promise.all([
      db.collection("projectViews").countDocuments({ projectId }, { maxTimeMS: 3000 }),
      db.collection("projectStars").countDocuments({ projectId }, { maxTimeMS: 3000 }),
    ]).then(([reads, stars]) => ({ reads, stars })),
    loadRelatedProjectCards(db, relatedProjectIds(snapshot)),
    loadCitedByProjectCards(db, id),
  ])
  const date = snapshot.createdAt instanceof Date && !Number.isNaN(snapshot.createdAt.getTime()) ? { label: new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(snapshot.createdAt), iso: snapshot.createdAt.toISOString() } : null
  const year = snapshot.dateEnded && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(snapshot.dateEnded) ? snapshot.dateEnded.slice(0, 4) : ""
  const viewingHistorical = requestedVersion !== undefined && validVersion(latestVersion) && requestedVersion !== latestVersion
  return <ProjectDetailView moderationHref={moderationHref} user={session?.user ? { id: session.user.id, name: session.user.name, email: session.user.email, image: session.user.image } : null} project={{
    id, title: snapshot.title, abstract: snapshot.abstract, topics: snapshot.topics, institution: snapshot.institution, campus: snapshot.campus, dateStarted: snapshot.dateStarted, dateEnded: snapshot.dateEnded, contributors: snapshot.contributors, links: snapshot.links, references, citedBy, demoCount: snapshot.demos.length, date, counts, historical: viewingHistorical, status: "ok",
    ...(version ? { demoBase: `/api/projects/${id}/versions/${version.version}/demos` } : {}),
    ...(viewingHistorical && version ? { archivedSnapshot: { publishedAt: version.capturedAt.toISOString() } } : {}),
    citation: { title: snapshot.title, authors: snapshot.contributors ?? [], completionYear: year, institution: formatInstitution(snapshot, { citation: true }), projectType: snapshot.projectType === "thesis" ? "Thesis" : "", url: canonicalProjectUrl(process.env.BETTER_AUTH_URL ?? "", id, version?.version), ...(version ? { version: version.version } : {}) },
  }} />
}
