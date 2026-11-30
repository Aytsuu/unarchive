import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { RelatedProjectCard as RelatedProject } from "@/lib/projects/related-projects"

export function RelatedProjectCard({ project }: { project: RelatedProject }) {
  return (
    <Link href={project.href} className="flex items-center gap-4 px-5 py-4 outline-none focus-visible:bg-accent hover:bg-accent/50 transition-colors">
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium wrap-break-word">{project.title}</span>
        {project.abstract ? (
          <span className="mt-1 line-clamp-1 wrap-break-word text-sm text-muted-foreground">{project.abstract}</span>
        ) : null}
      </span>
      <span className="text-muted-foreground shrink-0">
        <HugeiconsIcon icon={ArrowRight01Icon} size={18} aria-hidden="true" />
      </span>
    </Link>
  )
}

export function ConnectedProjectsSection({
  references,
  citedBy,
}: {
  references: RelatedProject[]
  citedBy: RelatedProject[]
}) {
  const hasReferences = references.length > 0
  const hasCitedBy = citedBy.length > 0

  if (!hasReferences && !hasCitedBy) return null

  // Default to the non-empty tab (citedBy first if both or citedBy has items, else references)
  const defaultTab = hasCitedBy ? "citedBy" : "references"

  return (
    <section aria-labelledby="connected-projects-heading">
      <Tabs defaultValue={defaultTab} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="connected-projects-heading" className="text-lg font-medium">Connected projects</h2>
          <TabsList variant="default" className="rounded-4xl p-1">
            <TabsTrigger value="citedBy" className="rounded-4xl px-3 py-1 text-sm font-medium">
              Cited by <span className="ml-1 text-muted-foreground">{citedBy.length}</span>
            </TabsTrigger>
            <TabsTrigger value="references" className="rounded-4xl px-3 py-1 text-sm font-medium">
              References <span className="ml-1 text-muted-foreground">{references.length}</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="citedBy" className="mt-0">
          {hasCitedBy ? (
            <ul className="divide-y overflow-hidden rounded-[20px] border bg-card">
              {citedBy.map((project) => (
                <li key={project.id}>
                  <RelatedProjectCard project={project} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-[20px] border bg-card p-6 text-center text-sm text-muted-foreground">
              No citations yet.
            </div>
          )}
        </TabsContent>

        <TabsContent value="references" className="mt-0">
          {hasReferences ? (
            <ul className="divide-y overflow-hidden rounded-[20px] border bg-card">
              {references.map((project) => (
                <li key={project.id}>
                  <RelatedProjectCard project={project} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-[20px] border bg-card p-6 text-center text-sm text-muted-foreground">
              No project references listed.
            </div>
          )}
        </TabsContent>
      </Tabs>
    </section>
  )
}

export function RelatedProjectSection({ title, headingId, projects }: { title: string; headingId: string; projects: RelatedProject[] }) {
  if (!projects.length) return null
  return (
    <section className="mt-8 space-y-2" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-xl font-medium">{title}</h2>
      <ul className="space-y-2">
        {projects.map((project) => <li key={project.id}><RelatedProjectCard project={project} /></li>)}
      </ul>
    </section>
  )
}

