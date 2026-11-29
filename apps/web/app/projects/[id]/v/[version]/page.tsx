import type { Metadata } from "next"
import { HydrationBoundary } from "@tanstack/react-query"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ProjectDetailClient, ProjectDetailFallback } from "@/components/projects/project-detail-client"
import { getProjectDetailState, projectMetadata } from "@/lib/projects/detail"

type VersionParams = Promise<{ id: string; version: string }>

function parseVersion(value: string) {
  return /^[1-9]\d*$/.test(value) ? Number(value) : null
}

export async function generateMetadata({ params }: { params: VersionParams }): Promise<Metadata> {
  const { id, version } = await params
  const number = parseVersion(version)
  return number === null ? { title: "Project not found | Unarchive" } : projectMetadata(id, number)
}

// Public and cached like the latest version; per-visitor state loads on the client.
async function VersionContent({ params }: { params: VersionParams }) {
  const { id, version } = await params
  const number = parseVersion(version)
  if (number === null) notFound()
  const detail = await getProjectDetailState(id, number)
  if (detail.status === "missing") notFound()
  return <HydrationBoundary state={detail.state}><ProjectDetailClient id={id.toLowerCase()} version={number} /></HydrationBoundary>
}

export default function VersionPage({ params }: { params: VersionParams }) {
  return <Suspense fallback={<ProjectDetailFallback versioned />}><VersionContent params={params} /></Suspense>
}
