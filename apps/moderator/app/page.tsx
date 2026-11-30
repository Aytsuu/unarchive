import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"
import { listPendingSubmissions } from "@unarchive/domain/submissions"
import { PageSkeleton } from "@/components/page-skeleton"
import { ProjectList, type ProjectListItem } from "@/components/projects/project-list"
import { buttonVariants } from "@/components/ui/button"
import { ModerationHeader } from "../components/moderation-header"
import { requireModerator } from "../lib/gate"
import { db } from "@unarchive/server/mongodb"

function formatSubmitted(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

type QueueCard = ProjectListItem & { submittedAt: string; campusCustom: boolean }

async function Queue() {
  await connection()
  const user = await requireModerator()
  const submissions = await listPendingSubmissions(db)
  const home = process.env.WEB_APP_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000"
  return (
    <div className="min-h-dvh">
      <ModerationHeader home={home} user={{ id: user.id, name: user.name, email: user.email, image: user.image ?? null }} />
      <main className="mx-auto w-full max-w-341.5 px-5 pt-12 pb-16">
        <h1 id="moderation-heading" className="text-3xl font-medium tracking-tight">Moderation</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Review projects submitted for publication before they appear on the public site.</p>
        <section aria-label="Submissions awaiting review" className="mt-8">
          {submissions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
              <span className="flex size-24 items-center justify-center" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/icons/package-open.svg" alt="" className="size-24 dark:invert" />
              </span>
              <h2 className="mt-3 text-base font-medium">No submissions to review</h2>
              <p className="mt-1 text-sm text-muted-foreground">New submissions will appear here when they’re ready for review.</p>
            </div>
          ) : (
            <ProjectList<QueueCard>
              className="mt-3.75"
              titleAs="h2"
              projects={submissions.map((submission: { id: string; ownerName: string; institution: string; campus?: string; campusCustom?: boolean; title: string; abstract: string; submittedAt: string; topics: string[] }): QueueCard => ({
                id: submission.id,
                title: submission.title,
                abstract: submission.abstract,
                institution: submission.institution,
                campus: submission.campus,
                publisher: submission.ownerName,
                topics: submission.topics,
                submittedAt: submission.submittedAt,
                campusCustom: submission.campusCustom === true,
              }))}
              meta={(submission) => (
                <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
                  <p>Submitted {formatSubmitted(submission.submittedAt)}</p>
                  <div className="flex shrink-0 items-center gap-2">
                    {submission.campusCustom && <p className="rounded-4xl border border-border px-2.5 py-1 text-xs font-medium text-foreground" title="The campus was typed in because it is not in the directory">Custom campus</p>}
                    <p className="rounded-4xl bg-secondary px-2.5 py-1 text-xs font-medium text-foreground">Pending</p>
                  </div>
                </div>
              )}
              actions={(submission) => <Link href={`/reviews/${submission.id}`} className={buttonVariants({ className: "w-22.25" })}>Review</Link>}
            />
          )}
        </section>
      </main>
    </div>
  )
}

export default function ModerationQueuePage() {
  return <Suspense fallback={<PageSkeleton label="Loading moderation queue" wide />}><Queue /></Suspense>
}
