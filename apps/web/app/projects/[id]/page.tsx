import type { Metadata } from "next"
import { HydrationBoundary } from "@tanstack/react-query"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ProjectDetailClient, ProjectDetailFallback } from "@/components/projects/project-detail-client"
import { getProjectDetailState, projectMetadata } from "@/lib/projects/detail"

export async function generateMetadata({ params }: PageProps<"/projects/[id]">): Promise<Metadata> {
  const { id } = await params
  return projectMetadata(id)
}

// Public and cached: no session or request data is read here. Per-visitor state loads on the client.
async function ProjectDetail({ params }: Pick<PageProps<"/projects/[id]">, "params">) {
  const { id } = await params
  const detail = await getProjectDetailState(id)
  if (detail.status === "missing") notFound()
  return <HydrationBoundary state={detail.state}><ProjectDetailClient id={id.toLowerCase()} /></HydrationBoundary>
}

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  return <Suspense fallback={<ProjectDetailFallback />}><ProjectDetail params={params} /></Suspense>
}
