"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ProjectListSkeleton } from "@/components/home/project-list-skeleton"
import { useHomeSession, useRequireSignedIn } from "@/components/home/use-home-session"
import { BackHeader } from "@/components/projects/back-header"
import { seedSavedFlags } from "@/components/projects/listing-cache"
import { ProjectList } from "@/components/projects/project-list"
import type { HomeProject } from "@/components/home/home-screen"
import { Button } from "@/components/ui/button"

type OwnedListing = { projects: HomeProject[] }

export function MyProjectsClient() {
  const queryClient = useQueryClient()
  const session = useHomeSession()
  useRequireSignedIn(session)
  const userId = session.data?.user?.id
  const query = useQuery({
    queryKey: ["my-projects", userId],
    enabled: Boolean(userId),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }): Promise<OwnedListing> => {
      const response = await fetch("/api/my-projects", { signal, cache: "no-store" })
      if (!response.ok) throw new Error("Unable to load your projects.")
      const payload = await response.json() as { success?: boolean; data?: OwnedListing }
      if (!payload.success || !payload.data) throw new Error("Unable to load your projects.")
      seedSavedFlags(queryClient, userId!, payload.data.projects)
      return payload.data
    },
  })

  return (
    <main className="min-h-dvh bg-background px-5 pb-20 text-foreground">
      <BackHeader title="My projects" />
      <section className="mx-auto mt-12.75 w-full max-w-341.5">
        {session.isError ? (
          <div role="alert">
            <p className="text-sm text-muted-foreground">Unable to load your session. Please try again.</p>
            <Button className="mt-3" variant="outline" onClick={() => void session.refetch()}>Retry</Button>
          </div>
        ) : !userId || query.isPending ? (
          <ProjectListSkeleton card />
        ) : query.isError ? (
          <div role="alert">
            <p className="text-sm text-muted-foreground">Unable to load your projects. Please try again.</p>
            <Button className="mt-3" variant="outline" onClick={() => void query.refetch()}>Retry</Button>
          </div>
        ) : query.data.projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-10">
            <span className="flex size-24 items-center justify-center" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/icons/package-open.svg" alt="" className="size-24 dark:invert" />
            </span>
            <p className="text-center text-sm text-muted-foreground">You have not published any projects yet.</p>
          </div>
        ) : (
          <ProjectList projects={query.data.projects} scope={userId} />
        )}
      </section>
    </main>
  )
}
