"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { Suspense } from "react"
import { SessionError } from "@/components/home/home-client"
import { ProjectListSkeleton } from "@/components/home/project-list-skeleton"
import { ProjectSearchQuery } from "@/components/home/project-query"
import { useHomeSession } from "@/components/home/use-home-session"
import { TopicListingQuery } from "@/components/topics/topic-query"
import { TopicScreen } from "@/components/topics/topic-screen"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { topicFromSlug } from "@/lib/projects/topic-slug.mjs"

const titleSkeleton = <Skeleton aria-hidden="true" className="h-6 w-48" />

// useParams postpones while the shared App Shell is prerendered, so it gets its own boundary: the shell shows
// a title placeholder and the client fills in the topic name as soon as it hydrates.
function TopicTitleFromUrl() {
  const topic = topicFromSlug(useParams<{ topic: string }>().topic)
  return topic ? <h1 className="truncate text-xl font-medium">{topic}</h1> : titleSkeleton
}

// Mirrors TopicScreen (header, then the listing column) so the swap to real content does not shift layout.
export function TopicPageSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <main className="flex-1 pb-16" aria-busy="true">
        <header className="flex w-full items-center justify-between gap-4 px-5 pt-9.25 sm:pl-7.5 sm:pr-8.5">
          <div className="flex min-w-0 items-center gap-5.25 max-sm:gap-1">
            <Link href="/home" aria-label="Back to home" className={buttonVariants({ variant: "secondary", size: "icon" })}>
              <span aria-hidden="true" className="relative block size-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/publish/undo-curve.svg" alt="" className="absolute left-[1.75px] top-[5.9px] dark:invert" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/publish/undo-arrow.svg" alt="" className="absolute left-[1.75px] top-[2.9px] dark:invert" />
              </span>
            </Link>
            <Suspense fallback={titleSkeleton}><TopicTitleFromUrl /></Suspense>
          </div>
          <div aria-hidden="true" className="flex items-center gap-1 sm:gap-3">
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="size-9 rounded-full" />
          </div>
        </header>
        <div className="mx-auto mt-12.75 w-full max-w-341.5 px-5">
          <ProjectListSkeleton card />
        </div>
      </main>
    </div>
  )
}

export function TopicClient({ topic }: { topic: string }) {
  const session = useHomeSession()
  if (session.isPending) return <TopicPageSkeleton />
  if (session.isError) return <SessionError onRetry={() => void session.refetch()} />
  const { user, moderationHref } = session.data
  const scope = user?.id ?? "guest"
  return (
    <TopicScreen topic={topic} user={user} moderationHref={moderationHref} searchControl={<Suspense fallback={null}><ProjectSearchQuery scope={scope} /></Suspense>}>
      <Suspense fallback={<ProjectListSkeleton card />}><TopicListingQuery topic={topic} scope={scope} /></Suspense>
    </TopicScreen>
  )
}
