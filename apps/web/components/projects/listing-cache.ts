import type { QueryClient } from "@tanstack/react-query"

type CachedListing = { projects: { id: string; saved?: boolean }[] }

// Every client cache that shows project cards (home, topic pages, my projects). Reads, stars, edits and
// withdrawals change what these show, so they are invalidated together.
const listingRoots = ["project-list", "topic-list", "my-projects"] as const

export function invalidateProjectListings(queryClient: QueryClient) {
  return Promise.all(listingRoots.map((root) => queryClient.invalidateQueries({ queryKey: [root] })))
}

// The listing API already returns each card's saved flag for signed-in users. Writing it into the
// per-card queries keeps them authoritative, so cards do not each refetch /saved when a list mounts.
export function seedSavedFlags(queryClient: QueryClient, scope: string, projects: { id: string; saved?: boolean }[]) {
  if (scope === "guest") return
  for (const project of projects) {
    if (typeof project.saved === "boolean") queryClient.setQueryData(["project-saved", scope, project.id], project.saved)
  }
}

// Keeps cached lists in step with a save or unsave without refetching them.
export function patchSavedFlag(queryClient: QueryClient, scope: string, projectId: string, saved: boolean) {
  for (const root of listingRoots) {
    queryClient.setQueriesData<CachedListing>({ queryKey: [root, scope] }, (data) => data && Array.isArray(data.projects)
      ? { ...data, projects: data.projects.map((project) => project.id === projectId ? { ...project, saved } : project) }
      : data)
  }
}
