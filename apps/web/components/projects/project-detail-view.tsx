"use client"

import Link from "next/link"
import { useState } from "react"
import type { HomeUser } from "@/components/home/account-menu"
import { HeaderActions } from "@/components/home/header-actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  LinkSquare02Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons"
import { GuestProjectMetrics, ProjectCountsBadges, ProjectMetrics } from "@/components/projects/project-metrics"
import { ProjectAbstract } from "@/components/projects/project-abstract"
import { ProjectTopics } from "@/components/projects/project-topics"
import { ArchivedSnapshotBanner } from "@/components/projects/archived-snapshot-banner"
import { CitationBody, ProjectCitation } from "@/components/projects/project-citation"
import { ConnectedProjectsSection } from "@/components/projects/related-project-card"
import { Skeleton } from "@/components/ui/skeleton"
import type { PublicProject } from "@/lib/projects/project-detail-types"
import { formatInstitution } from "@unarchive/domain/institutions"
import { createCitation } from "@/lib/projects/citation"
import { citationUrlForOrigin } from "@/lib/projects/citation-url"

function safeLink(value: string) {
  try {
    const url = new URL(value)
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.href : null
  } catch { return null }
}

function formatMonth(value: string) {
  if (!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null
  const date = new Date(`${value}-01T00:00:00Z`)
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(date)
}

function formatShortMonthYear(value: string) {
  if (!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null
  const date = new Date(`${value}-01T00:00:00Z`)
  return new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" }).format(date)
}

function formatDuration(dateStarted?: string, dateEnded?: string) {
  const start = dateStarted ? formatMonth(dateStarted) : null
  const end = dateEnded ? formatMonth(dateEnded) : null
  if (start && end) return `${start} – ${end}`
  return start ?? end ?? null
}

function formatShortDuration(dateStarted?: string, dateEnded?: string) {
  const start = dateStarted ? formatShortMonthYear(dateStarted) : null
  const end = dateEnded ? formatShortMonthYear(dateEnded) : null
  if (start && end) return `${start} – ${end}`
  return start ?? end ?? null
}

function formatShortPublishedDate(date: { label: string; iso: string } | null) {
  if (!date?.iso) return date?.label ?? null
  try {
    const d = new Date(date.iso)
    if (isNaN(d.getTime())) return date.label
    return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d)
  } catch {
    return date.label
  }
}

function formatFullPublishedDate(date: { label: string; iso: string } | null) {
  if (!date?.iso) return date?.label ?? null
  try {
    const d = new Date(date.iso)
    if (isNaN(d.getTime())) return date.label
    return new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d)
  } catch {
    return date.label
  }
}

function truncateUrl(url: string) {
  try {
    const parsed = new URL(url)
    const hostAndPath = `${parsed.host}${parsed.pathname}`.replace(/\/$/, "")
    if (hostAndPath.length > 20) {
      return `${hostAndPath.slice(0, 15)}…${hostAndPath.slice(-3)}`
    }
    return hostAndPath
  } catch {
    return url.length > 20 ? `${url.slice(0, 15)}…${url.slice(-3)}` : url
  }
}

function HeaderPlaceholder() {
  return <div aria-hidden="true" className="flex items-center gap-1 sm:gap-3"><Skeleton className="size-9 rounded-full" /></div>
}

function DetailsList({ project }: { project: PublicProject }) {
  const institution = formatInstitution(project)
  const duration = formatDuration(project.dateStarted, project.dateEnded)
  const published = formatFullPublishedDate(project.date)
  const version = project.citation?.version
  const isLatest = !project.historical
  const validLinks = (project.links ?? []).map((l) => ({ href: safeLink(l), raw: l })).filter((l): l is { href: string; raw: string } => Boolean(l.href))

  const rows: { label: string; value: React.ReactNode }[] = []

  if (institution) {
    rows.push({
      label: "Institution",
      value: <span className="min-w-0 wrap-break-word">{institution}</span>,
    })
  }

  if (duration) {
    rows.push({
      label: "Duration",
      value: <span className="min-w-0">{duration}</span>,
    })
  }

  if (published) {
    rows.push({
      label: "Published",
      value: (
        <span className="min-w-0">
          <time dateTime={project.date?.iso}>{published}</time>
        </span>
      ),
    })
  }

  if (version !== undefined) {
    rows.push({
      label: "Version",
      value: (
        <span className="min-w-0">
          v{version}{isLatest ? <span className="text-muted-foreground"> · latest</span> : null}
        </span>
      ),
    })
  }

  if (validLinks.length > 0) {
    rows.push({
      label: "Links",
      value: (
        <div className="min-w-0 space-y-1">
          {validLinks.map(({ href, raw }, idx) => (
            <a
              key={idx}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 text-foreground underline decoration-border underline-offset-4"
            >
              <span className="truncate">{truncateUrl(raw)}</span>
              <HugeiconsIcon icon={LinkSquare02Icon} size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
            </a>
          ))}
        </div>
      ),
    })
  }

  return (
    <dl className="divide-y">
      {rows.map((row, idx) => (
        <div key={idx} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 py-3 text-sm first:pt-0">
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className="min-w-0">{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function MobileCollapsibleCitation({ project }: { project: PublicProject }) {
  const [status, setStatus] = useState("")

  async function copyCitation() {
    const citation = createCitation({ ...project.citation, url: citationUrlForOrigin(project.citation.url ?? "", window.location.origin, process.env.NODE_ENV === "production") })
    if (!citation.ok) return
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable")
      await navigator.clipboard.writeText(citation.text)
      setStatus("Citation copied.")
    } catch {
      setStatus("Unable to copy automatically. Select and copy the citation text instead.")
    }
  }

  return (
    <Collapsible className="rounded-[20px] border bg-card">
      <CollapsibleTrigger className="flex w-full cursor-pointer list-none items-center justify-between px-5 py-4 text-base font-medium group">
        <span>Cite this project</span>
        <span className="text-muted-foreground transition-transform group-data-open:rotate-180">
          <HugeiconsIcon icon={ArrowDown01Icon} size={18} aria-hidden="true" />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent className="px-5 pb-5 pt-0">
        <CitationBody props={project.citation} copyCitation={copyCitation} status={status} />
      </CollapsibleContent>
    </Collapsible>
  )
}

// The project content is public and cached; who is looking (session, ownership, star, saved) is filled in on
// the client. `partial` projects come from a list card and show placeholders for the sections cards lack.
export function ProjectDetailView({ project, user, sessionPending = false, moderationHref }: { project: PublicProject; user: HomeUser | null; sessionPending?: boolean; moderationHref?: string }) {
  const partial = project.partial === true
  // Archived snapshots offer neither editing nor proposals. Signed-in actions wait for ownership to be known.
  function actions(isOwner: boolean | undefined) {
    if (project.historical || (user && isOwner === undefined)) return null
    if (user && isOwner) {
      return (
        <Link href={`/projects/${project.id}/edit`} className={buttonVariants({ variant: "secondary", className: "max-sm:w-full" })}>
          <HugeiconsIcon icon={PencilEdit02Icon} size={16} data-icon="inline-start" aria-hidden="true" />
          Edit project
        </Link>
      )
    }
    return (
      <Link
        href={user ? `/projects/${project.id}/submit-proposal` : "/login"}
        className={buttonVariants({ className: "max-sm:w-full" })}
      >
        <HugeiconsIcon icon={PencilEdit02Icon} size={16} data-icon="inline-start" aria-hidden="true" />
        Submit a Proposal
      </Link>
    )
  }

  const institution = formatInstitution(project)
  const shortPublished = formatShortPublishedDate(project.date)
  const shortDuration = formatShortDuration(project.dateStarted, project.dateEnded)

  return (
    <main className="min-h-dvh bg-background pb-24 text-foreground">
      <header className="flex w-full items-center justify-between gap-4 px-5 pt-9.25 sm:pl-7.5 sm:pr-8.5">
        <div className="flex items-center gap-5.25 max-sm:gap-1">
          <Link href="/home" aria-label="Back to home" className={buttonVariants({ variant: "secondary", size: "icon" })}>
            <span aria-hidden="true" className="relative block size-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/publish/undo-curve.svg" alt="" className="absolute left-[1.75px] top-[5.9px] dark:invert" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/publish/undo-arrow.svg" alt="" className="absolute left-[1.75px] top-[2.9px] dark:invert" />
            </span>
          </Link>
          <span className="hidden text-xl font-medium sm:inline">Project</span>
        </div>
        {sessionPending ? <HeaderPlaceholder /> : <HeaderActions user={user} moderationHref={moderationHref} />}
      </header>

      <article aria-busy={partial || undefined} className="mx-auto w-full max-w-6xl px-5 lg:px-8 mt-10 sm:mt-12">
        {project.archivedSnapshot && <ArchivedSnapshotBanner projectId={project.id} publishedAt={project.archivedSnapshot.publishedAt} />}

        {/* Hero section */}
        <section className="border-b pb-8">
          <ProjectTopics topics={project.topics ?? []} />

          <h1 className="mt-4 text-3xl sm:text-[32px] font-medium leading-tight tracking-tight max-w-4xl wrap-break-word">
            {project.title}
          </h1>

          {(!!project.contributors?.length || institution) && (
            <p className="mt-3 text-base">
              {!!project.contributors?.length && (
                <span className="font-medium">{project.contributors.join(", ")}</span>
              )}
              {institution && (
                <span className="text-muted-foreground">
                  {project.contributors?.length ? ` · ${institution}` : institution}
                </span>
              )}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {shortPublished && (
              <span className="inline-flex items-center gap-x-3">
                <span>Published {shortPublished}</span>
                <span aria-hidden="true" className="text-muted-foreground/60">·</span>
              </span>
            )}
            {shortDuration && (
              <span className="inline-flex items-center gap-x-3">
                <span>{shortDuration}</span>
                <span aria-hidden="true" className="text-muted-foreground/60">·</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="block h-3 w-[16.65px] shrink-0 bg-current mask-[url('/assets/icons/eye.svg')] mask-contain mask-center mask-no-repeat" />
              {project.counts.reads} {project.counts.reads === 1 ? "read" : "reads"}
            </span>
          </div>

          <div className="mt-6 flex min-h-9 flex-wrap items-center gap-2">
            {sessionPending ? (
              <>
                {!project.historical && (
                  <Button disabled className="opacity-60 max-sm:w-full">
                    <HugeiconsIcon icon={PencilEdit02Icon} size={16} data-icon="inline-start" aria-hidden="true" />
                    Submit a Proposal
                  </Button>
                )}
                <ProjectCountsBadges counts={project.counts} />
              </>
            ) : user ? (
              <ProjectMetrics
                key={`${user.id}:${project.id}`}
                projectId={project.id}
                title={project.title}
                scope={user.id}
                counts={project.counts}
                actions={(metrics) => actions(metrics?.isOwner)}
              />
            ) : (
              <GuestProjectMetrics
                projectId={project.id}
                title={project.title}
                counts={project.counts}
                actions={actions(false)}
              />
            )}
          </div>
        </section>

        {/* Body grid */}
        <div className="mt-8 lg:mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
          {/* Main column */}
          <div className="min-w-0 space-y-12">
            {/* Abstract */}
            {project.abstract && (
              <section aria-labelledby="abstract-heading">
                <h2 id="abstract-heading" className="text-lg font-medium">Abstract</h2>
                <ProjectAbstract text={project.abstract} />
              </section>
            )}

            {/* Demos gallery */}
            {project.demoCount > 0 && (
              <section aria-labelledby="demos-heading">
                <h2 id="demos-heading" className="text-lg font-medium">Demos</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {Array.from({ length: project.demoCount }, (_, index) => (
                    <figure key={index} className="space-y-2">
                      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-[20px] border bg-card">
                        {/* Snapshot demo endpoints serve sanitized uploads with varying dimensions */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`${project.demoBase ?? `/api/projects/${project.id}/demos`}/${index}`}
                          alt={`Demo ${index + 1} for ${project.title}`}
                          className="h-full w-full object-contain"
                          loading="lazy"
                        />
                      </div>
                      <figcaption className="text-sm text-muted-foreground">Demo {index + 1}</figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {/* Connected projects */}
            {partial ? (
              <Skeleton aria-hidden="true" className="h-28 w-full rounded-[20px]" />
            ) : (
              <ConnectedProjectsSection references={project.references ?? []} citedBy={project.citedBy ?? []} />
            )}
          </div>

          {/* Rail (desktop aside) */}
          <aside className="min-w-0 space-y-8 lg:sticky lg:top-8 lg:self-start max-lg:hidden" aria-label="Project information">
            <section aria-labelledby="details-heading">
              <h2 id="details-heading" className="mb-4 text-base font-medium">Details</h2>
              <DetailsList project={project} />
            </section>

            {partial ? (
              <Skeleton aria-hidden="true" className="h-48 w-full rounded-[20px]" />
            ) : (
              <ProjectCitation {...project.citation} />
            )}
          </aside>

          {/* Mobile rail (< lg) */}
          <div className="space-y-6 lg:hidden">
            <section aria-labelledby="mobile-details-heading">
              <h2 id="mobile-details-heading" className="mb-4 text-lg font-medium">Details</h2>
              <DetailsList project={project} />
            </section>

            {partial ? (
              <Skeleton aria-hidden="true" className="h-14 w-full rounded-[20px]" />
            ) : (
              <MobileCollapsibleCitation project={project} />
            )}
          </div>
        </div>
      </article>
    </main>
  )
}


