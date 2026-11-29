"use client"

import { Suspense } from "react"
import { HomeScreen } from "@/components/home/home-screen"
import { TopicsSkeleton } from "@/components/home/home-skeletons"
import { ProjectListSkeleton } from "@/components/home/project-list-skeleton"
import { ProjectListingQuery, ProjectSearchQuery, ProjectTopicsQuery } from "@/components/home/project-query"
import { useHomeSession } from "@/components/home/use-home-session"
import { Button } from "@/components/ui/button"
import { projectTopicsArgs } from "@/lib/projects/home-query-args.mjs"

export { useHomeSession } from "@/components/home/use-home-session"

export function HomePageSkeleton() {
  return <main className="min-h-dvh bg-background"><div className="mx-auto w-full max-w-341.5 px-5 pt-24"><TopicsSkeleton /><ProjectListSkeleton card /></div></main>
}

export function SessionError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto w-full max-w-341.5 px-5 pt-24" role="alert">
        <p className="text-sm text-muted-foreground">Unable to load your session. Please try again.</p>
        <Button className="mt-3" variant="outline" onClick={onRetry}>Retry</Button>
      </div>
    </main>
  )
}

export function HomeClient() {
  const session = useHomeSession()
  if (session.isPending) return <HomePageSkeleton />
  if (session.isError) return <SessionError onRetry={() => void session.refetch()} />
  const { user, moderationHref } = session.data
  const scope = user?.id ?? "guest"
  return <HomeScreen user={user} moderationHref={moderationHref} searchControl={<Suspense fallback={null}><ProjectSearchQuery scope={scope} /></Suspense>} topicsContent={<ProjectTopicsQuery {...projectTopicsArgs({ scope })} />}>
    <Suspense fallback={<ProjectListSkeleton card />}><ProjectListingQuery scope={scope} /></Suspense>
  </HomeScreen>
}
