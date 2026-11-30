"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, type ReactNode } from "react"
import { invalidateProjectListings } from "@/components/projects/listing-cache"
import { ProjectSaveButton } from "@/components/projects/project-save-button"
import { patchProjectCounts, patchProjectMetrics, useProjectMetrics } from "@/components/projects/project-queries"
import { Button } from "@/components/ui/button"
import { projectMetricsQueryKey, starsLabel, type ProjectCounts, type ProjectMetricsData } from "@/lib/projects/project-detail-types"

// Reads are deduplicated per day on the server; this skips repeat POSTs for pages revisited in the same tab.
const recordedReads = new Set<string>()

type StarResult = { stars: number; starred: boolean }

/** Counts only, while the visitor's session is still unknown. */
export function ProjectCountsBadges({ counts }: { counts: ProjectCounts }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="default"
        disabled
        aria-label={starsLabel(counts.stars)}
        className="opacity-60"
      >
        <span aria-hidden="true" className="block size-[15px] shrink-0 bg-current text-[color-mix(in_oklab,var(--border)_75%,var(--foreground))] mask-[url('/assets/icons/star.svg')] mask-contain mask-center mask-no-repeat" />
        <span>Star</span>
        <span className="text-muted-foreground">{counts.stars}</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="default"
        disabled
        className="opacity-60 max-sm:px-0 max-sm:size-9 max-sm:pl-0"
        aria-hidden="true"
      >
        <span className="block h-3.5 w-3 bg-current mask-[url('/assets/icons/bookmark-save.svg')] mask-contain mask-center mask-no-repeat text-foreground" />
        <span className="max-sm:hidden">Save</span>
      </Button>
    </div>
  )
}

export function GuestProjectMetrics({ projectId, title, counts, actions }: { projectId: string; title: string; counts: ProjectCounts; actions?: ReactNode }) {
  const metrics = useProjectMetrics(projectId, "guest", counts).data ?? { ...counts }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {actions}
      <span
        aria-label={starsLabel(metrics.stars)}
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-4xl border border-border bg-input/30 px-3 pl-2.5 text-sm font-medium"
      >
        <span aria-hidden="true" className="block size-[15px] shrink-0 bg-current text-[color-mix(in_oklab,var(--border)_75%,var(--foreground))] mask-[url('/assets/icons/star.svg')] mask-contain mask-center mask-no-repeat" />
        <span>Star</span>
        <span className="text-muted-foreground">{metrics.stars}</span>
      </span>
      <ProjectSaveButton projectId={projectId} title={title} scope="guest" variant="hero" />
    </div>
  )
}

export function ProjectMetrics({ projectId, title, scope, counts, actions }: { projectId: string; title: string; scope: string; counts: ProjectCounts; actions: (metrics: ProjectMetricsData | undefined) => ReactNode }) {
  const queryClient = useQueryClient()
  const key = projectMetricsQueryKey(scope, projectId)
  const query = useProjectMetrics(projectId, scope, counts)
  const live = query.isSuccess && !query.isPlaceholderData ? query.data : undefined
  const metrics = query.data ?? { ...counts, starred: false, saved: false, isOwner: false, signedIn: true }
  const savedKnown = live !== undefined || queryClient.getQueryData(["project-saved", scope, projectId]) !== undefined

  const baselineReads = counts.reads
  useEffect(() => {
    if (recordedReads.has(projectId)) return
    const controller = new AbortController()
    fetch(`/api/projects/${projectId}/reads`, {
      method: "POST", signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("Read count unavailable")
      const result = await response.json()
      if (!controller.signal.aborted && typeof result.data?.reads === "number") {
        const reads: number = result.data.reads
        recordedReads.add(projectId)
        patchProjectMetrics(queryClient, scope, projectId, { reads })
        patchProjectCounts(queryClient, projectId, { reads })
        if (reads !== baselineReads) void invalidateProjectListings(queryClient)
      }
    }).catch(() => { if (!controller.signal.aborted) console.warn("Project read could not be recorded") })
    return () => controller.abort()
  }, [baselineReads, projectId, queryClient, scope])

  const star = useMutation({
    mutationFn: async (starred: boolean): Promise<StarResult> => {
      const response = await fetch(`/api/projects/${projectId}/stars`, { method: starred ? "PUT" : "DELETE" })
      if (!response.ok) throw new Error("Unable to update your star. Please try again.")
      const result = await response.json()
      if (typeof result.data?.stars !== "number" || typeof result.data?.starred !== "boolean") throw new Error("Unable to update your star. Please try again.")
      return { stars: result.data.stars, starred: result.data.starred }
    },
    onMutate: async (starred) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ProjectMetricsData>(key)
      if (previous) queryClient.setQueryData<ProjectMetricsData>(key, { ...previous, starred, stars: Math.max(0, previous.stars + (starred ? 1 : -1)) })
      return previous
    },
    onError: (_error, _starred, previous) => {
      if (previous) queryClient.setQueryData(key, previous)
    },
    onSuccess: (result) => {
      patchProjectMetrics(queryClient, scope, projectId, result)
      patchProjectCounts(queryClient, projectId, { stars: result.stars })
      void invalidateProjectListings(queryClient)
    },
  })

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {actions(live)}
        <Button
          type="button"
          variant="outline"
          size="default"
          aria-label={metrics.starred ? "Remove star from project" : "Star project"}
          aria-pressed={metrics.starred}
          disabled={!live || star.isPending}
          onClick={() => star.mutate(!metrics.starred)}
          className="focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {metrics.starred ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/assets/icons/star-filled.svg" alt="" className="size-[15px]" />
          ) : (
            <span aria-hidden="true" className="block size-[15px] shrink-0 bg-current text-[color-mix(in_oklab,var(--border)_75%,var(--foreground))] mask-[url('/assets/icons/star.svg')] mask-contain mask-center mask-no-repeat" />
          )}
          <span>Star</span>
          <span className="text-muted-foreground">{metrics.stars}</span>
          <span className="sr-only" aria-live="polite">{starsLabel(metrics.stars)}</span>
        </Button>
        {savedKnown ? (
          <ProjectSaveButton projectId={projectId} title={title} scope={scope} initialSaved={live?.saved} variant="hero" />
        ) : (
          <Button
            type="button"
            variant="outline"
            size="default"
            disabled
            className="opacity-60 max-sm:px-0 max-sm:size-9 max-sm:pl-0"
            aria-hidden="true"
          >
            <span className="block h-3.5 w-3 bg-current mask-[url('/assets/icons/bookmark-save.svg')] mask-contain mask-center mask-no-repeat text-foreground" />
            <span className="max-sm:hidden">Save</span>
          </Button>
        )}
      </div>
      {star.isError && <p role="alert" className="text-sm text-destructive">Unable to update your star. Please try again.</p>}
      {query.isError && !live && <p role="alert" className="text-sm text-destructive">Unable to load your project status. <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => void query.refetch()}>Retry</Button></p>}
    </div>
  )
}

