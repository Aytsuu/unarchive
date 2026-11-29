"use client"

import Link from "next/link"
import { notFound, useParams } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { Suspense } from "react"
import { useHomeSession } from "@/components/home/use-home-session"
import { PageSkeleton } from "@/components/page-skeleton"
import { ProjectDetailView } from "@/components/projects/project-detail-view"
import { ProjectMissingError, projectFromListings, useProject } from "@/components/projects/project-queries"
import { Button } from "@/components/ui/button"
import { projectQueryKey, type ProjectDetailData } from "@/lib/projects/project-detail-types"

function WithdrawnProject() {
  return <main className="mx-auto max-w-3xl px-5 py-20"><h1 className="text-2xl font-medium">Project withdrawn</h1><p className="mt-3 text-muted-foreground">This project and its versions are no longer publicly available.</p><Link href="/home" className="mt-6 inline-block text-primary underline">Back to home</Link></main>
}

function ProjectLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-20" role="alert">
      <p className="text-sm text-muted-foreground">Unable to load this project. Please try again.</p>
      <Button className="mt-3" variant="outline" onClick={onRetry}>Retry</Button>
    </main>
  )
}

function skeletonLabel(version?: number) {
  return version === undefined ? "Loading project" : "Loading project version"
}

export function ProjectDetailClient({ id, version }: { id: string; version?: number }) {
  const project = useProject(id, version)
  const session = useHomeSession()
  if (project.error instanceof ProjectMissingError) notFound()
  if (!project.data) {
    if (project.isError) return <ProjectLoadError onRetry={() => void project.refetch()} />
    return <PageSkeleton label={skeletonLabel(version)} wide />
  }
  if (project.data.status === "withdrawn") return <WithdrawnProject />
  return <ProjectDetailView project={project.data} user={session.data?.user ?? null} sessionPending={session.isPending} moderationHref={session.data?.moderationHref} />
}

function ProjectDetailPreview({ versioned }: { versioned: boolean }) {
  const params = useParams<{ id: string; version?: string }>()
  const id = typeof params?.id === "string" ? params.id.toLowerCase() : ""
  const rawVersion = typeof params?.version === "string" ? params.version : ""
  const version = versioned && /^[1-9]\d{0,8}$/.test(rawVersion) ? Number(rawVersion) : undefined
  const queryClient = useQueryClient()
  const session = useHomeSession()
  const label = versioned ? "Loading project version" : "Loading project"
  if (!/^[a-f\d]{24}$/.test(id) || (versioned && version === undefined)) return <PageSkeleton label={label} wide />
  // Read the cache without subscribing: a query created here would be "existing" when the server's
  // HydrationBoundary arrives, which defers its data to an effect and leaves the server HTML as a skeleton.
  const cached = queryClient.getQueryData<ProjectDetailData>(projectQueryKey(id, version)) ?? (version === undefined ? projectFromListings(queryClient, id) : undefined)
  if (!cached) return <PageSkeleton label={label} wide />
  if (cached.status === "withdrawn") return <WithdrawnProject />
  return <ProjectDetailView project={cached} user={session.data?.user ?? null} sessionPending={session.isPending} moderationHref={session.data?.moderationHref} />
}

/**
 * Route fallback. During a client navigation the params are known, so it shows the cached project or the
 * list card that was clicked while the server render streams in. On the server it is the plain skeleton.
 */
export function ProjectDetailFallback({ versioned = false }: { versioned?: boolean }) {
  return <Suspense fallback={<PageSkeleton label={versioned ? "Loading project version" : "Loading project"} wide />}><ProjectDetailPreview versioned={versioned} /></Suspense>
}
