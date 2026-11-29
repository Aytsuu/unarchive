"use client"

import { formatInstitution } from "@unarchive/domain/institutions"
import { queryOptions, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query"
import { PROJECT_DETAIL_GC_MS, PROJECT_DETAIL_STALE_MS, PROJECT_METRICS_STALE_MS, projectMetricsQueryKey, projectQueryKey, type ProjectCounts, type ProjectDetailData, type ProjectMetricsData, type PublicProject } from "@/lib/projects/project-detail-types"

export class ProjectMissingError extends Error {
  constructor() { super("Project not found.") }
}

type ListedProject = { id: string; title?: string; abstract?: string; institution?: string; campus?: string; topics?: string[]; reads?: number; stars?: number }
type CachedListing = { projects?: ListedProject[] }

// Every list cache that holds project cards. Their entries seed the detail page while it loads.
const listingRoots = ["project-list", "topic-list", "my-projects"] as const

async function fetchProject(id: string, version: number | undefined, signal: AbortSignal): Promise<ProjectDetailData> {
  const response = await fetch(`/api/projects/${id}${version === undefined ? "" : `?version=${version}`}`, { signal, cache: "no-store" })
  if (response.status === 404) throw new ProjectMissingError()
  if (!response.ok) throw new Error("Unable to load this project.")
  const payload = await response.json() as { success?: boolean; data?: ProjectDetailData }
  if (!payload.success || !payload.data) throw new Error("Unable to load this project.")
  return payload.data
}

export function projectQueryOptions(id: string, version?: number) {
  return queryOptions({
    queryKey: projectQueryKey(id, version),
    queryFn: ({ signal }) => fetchProject(id.toLowerCase(), version, signal),
    staleTime: PROJECT_DETAIL_STALE_MS,
    gcTime: PROJECT_DETAIL_GC_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: (count, error) => !(error instanceof ProjectMissingError) && count < 2,
  })
}

// The card the visitor just clicked already has the title, abstract, topics, institution and counts.
// Showing those while the rest loads replaces the full-page skeleton.
export function projectFromListings(queryClient: QueryClient, id: string): PublicProject | undefined {
  const target = id.toLowerCase()
  for (const root of listingRoots) {
    for (const [, data] of queryClient.getQueriesData<CachedListing>({ queryKey: [root] })) {
      const card = Array.isArray(data?.projects) ? data.projects.find((project) => project.id.toLowerCase() === target) : undefined
      if (!card?.title) continue
      return {
        status: "ok", id: target, title: card.title, abstract: card.abstract, topics: card.topics, institution: card.institution, campus: card.campus,
        references: [], citedBy: [], demoCount: 0, date: null, historical: false,
        citation: { title: card.title, authors: [], completionYear: "", institution: formatInstitution(card, { citation: true }), projectType: "", url: "" },
        counts: { reads: card.reads ?? 0, stars: card.stars ?? 0 },
        partial: true,
      }
    }
  }
  return undefined
}

export function useProject(id: string, version?: number) {
  const queryClient = useQueryClient()
  return useQuery({
    ...projectQueryOptions(id, version),
    // Only the latest version matches what list cards show.
    placeholderData: version === undefined ? () => projectFromListings(queryClient, id) : undefined,
  })
}

async function fetchMetrics(id: string, signal: AbortSignal): Promise<ProjectMetricsData> {
  const response = await fetch(`/api/projects/${id}/metrics`, { signal, cache: "no-store" })
  if (!response.ok) throw new Error("Unable to load project metrics.")
  const payload = await response.json() as { success?: boolean; data?: ProjectMetricsData }
  if (!payload.success || !payload.data) throw new Error("Unable to load project metrics.")
  return payload.data
}

export function useProjectMetrics(id: string, scope: string, counts: ProjectCounts, enabled = true) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: projectMetricsQueryKey(scope, id),
    queryFn: async ({ signal }) => {
      const metrics = await fetchMetrics(id.toLowerCase(), signal)
      // The save button reads this flag; seeding it here saves a separate /saved request per page.
      if (metrics.signedIn && scope !== "guest") queryClient.setQueryData(["project-saved", scope, id.toLowerCase()], metrics.saved)
      return metrics
    },
    enabled,
    staleTime: PROJECT_METRICS_STALE_MS,
    gcTime: PROJECT_DETAIL_GC_MS,
    refetchOnWindowFocus: false,
    // Cached public counts stand in until the live, per-visitor values arrive.
    placeholderData: { ...counts, starred: false, saved: false, isOwner: false, signedIn: scope !== "guest" },
  })
}

export function patchProjectMetrics(queryClient: QueryClient, scope: string, id: string, patch: Partial<ProjectMetricsData>) {
  queryClient.setQueryData<ProjectMetricsData>(projectMetricsQueryKey(scope, id), (current) => current ? { ...current, ...patch } : current)
}

/** Keeps the public counts in the cached project in step with a read or star, without refetching it. */
export function patchProjectCounts(queryClient: QueryClient, id: string, patch: Partial<ProjectCounts>) {
  queryClient.setQueriesData<ProjectDetailData>({ queryKey: ["project", id.toLowerCase()] }, (current) => current?.status === "ok" ? { ...current, counts: { ...current.counts, ...patch } } : current)
}
