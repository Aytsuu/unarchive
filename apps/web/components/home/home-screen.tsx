import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/button"
import { topicStyles, TopicIcon } from "@/components/projects/topic-icon"
import { topicSlug } from "@/lib/projects/topic-slug.mjs"
import type { HomeUser } from "@/components/home/account-menu"
import { HeaderActions } from "@/components/home/header-actions"
import type { ReactNode } from "react"
import { BrandLogo } from "@/components/brand/brand-logo"
import { ResponsivePageSize } from "@/components/home/responsive-page-size"
import { ProjectList } from "@/components/projects/project-list"

export type HomeProject = { id: string; title: string; abstract: string; institution: string; campus?: string; publisher: string; topics: string[]; reads: number; stars: number; collaborators: number; saved?: boolean }

export function ProjectListing({ projects, total, search, page, pageSize, scope, isFetching = false }: { projects: HomeProject[]; total: number; search: string; page: number; pageSize: number; scope: string; isFetching?: boolean }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  function pageHref(target: number) {
    const params = new URLSearchParams({ page: String(target), size: String(pageSize) })
    if (search) params.set("q", search)
    return `/home?${params.toString()}`
  }
  return (
        <section aria-labelledby="projects-heading" aria-busy={isFetching || undefined} className="mt-14">
          <h2 id="projects-heading" className="text-base font-medium leading-5">Projects</h2>
          {search && <p className="mt-2 text-sm text-muted-foreground">Results for “{search}” · <Link href="/home" className="underline underline-offset-4">Clear search</Link></p>}
          <div className="mt-3.75">
            <ProjectList projects={projects} scope={scope} />
            {projects.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-3 py-10">
                <span className="flex size-24 items-center justify-center" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/icons/package-open.svg" alt="" className="size-24 dark:invert" />
                </span>
                <p className="text-center text-sm text-muted-foreground">{search ? "No projects match your search." : "No projects have been published yet."}</p>
              </div>
            )}
            {pages > 1 && <nav aria-label="Project pagination" className="mt-6 flex items-center justify-center gap-4">
              {page > 1 ? <Link href={pageHref(page - 1)} className={buttonVariants({ variant: "outline" })}>Previous</Link> : <Button variant="outline" disabled>Previous</Button>}
              <span className="text-sm text-muted-foreground" aria-live="polite">Page {page} of {pages}</span>
              {page < pages ? <Link href={pageHref(page + 1)} className={buttonVariants({ variant: "outline" })}>Next</Link> : <Button variant="outline" disabled>Next</Button>}
            </nav>}
          </div>
        </section>
  )
}

export function HomeScreen({ user, searchControl, topicsContent, children, moderationHref }: { user: HomeUser | null; searchControl: ReactNode; topicsContent: ReactNode; children: ReactNode; moderationHref?: string }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <main className="flex-1 pb-16">
        <ResponsivePageSize />
        <header className="flex items-center justify-between gap-2 px-3 pt-9.25 sm:gap-4 sm:pl-11.5 sm:pr-8.5">
          <Link href="/home" className="text-base font-medium sm:text-xl"><BrandLogo compactOnSmallScreens /></Link>
          <HeaderActions user={user} searchControl={searchControl} moderationHref={moderationHref} />
        </header>

        <div className="mx-auto mt-12.75 w-full max-w-341.5 px-5 sm:px-5">
          {topicsContent}
          {children}
        </div>
      </main>
    </div>
  )
}

export function HomeTopics() {
  return (
        <section aria-label="Topics" className="mb-10">
          <div className="grid grid-cols-1 gap-3.25 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Object.entries(topicStyles).map(([name, topic]) => <Link key={name} href={`/topics/${topicSlug(name)}`} className={`flex min-h-15 items-center gap-3 rounded-[20px] px-5 py-2 text-base font-medium leading-tight text-[#161616] outline-none focus-visible:ring-2 focus-visible:ring-ring ${topic.color}`}>
              <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center">
                <TopicIcon topic={name} size={24} />
              </span>
              <span>{name}</span>
            </Link>)}
          </div>
        </section>

  )
}
