import Link from "next/link"
import type { ReactNode } from "react"
import { ProjectSaveButton } from "@/components/projects/project-save-button"
import { TopicIcon, topicStyles } from "@/components/projects/topic-icon"
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { cn } from "cn"
import { formatInstitution } from "@unarchive/domain/institutions"

export const projectListGridClassName = "grid grid-cols-1 gap-3.75 sm:grid-cols-2"

export type ProjectListItem = {
  id: string
  title: string
  abstract?: string
  institution?: string
  /** Campus label, or a typed campus that is not in the directory; shown as "Institution — Campus". */
  campus?: string
  publisher?: string
  topics?: string[]
  reads?: number
  stars?: number
  saved?: boolean
}

function ProjectListMetrics({ project }: { project: ProjectListItem }) {
  const reads = project.reads ?? 0
  const stars = project.stars ?? 0
  return (
    <div className="flex items-center gap-6 text-xs whitespace-nowrap text-muted-foreground">
      <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="block h-3 w-[16.65px] shrink-0 bg-current mask-[url('/assets/icons/eye.svg')] mask-contain mask-center mask-no-repeat" /><span>{reads}</span><span>{reads === 1 ? "read" : "reads"}</span></span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="block size-3 shrink-0 bg-current mask-[url('/assets/icons/star.svg')] mask-contain mask-center mask-no-repeat" /><span>{stars}</span><span>stars</span></span>
    </div>
  )
}

function TopicAvatar({ topic }: { topic: string }) {
  return (
    <Avatar className="size-8 after:border-0">
      <AvatarFallback className={topicStyles[topic]?.color ?? "bg-secondary"}>
        <span className="flex items-center justify-center opacity-60"><TopicIcon topic={topic} size={16} /></span>
      </AvatarFallback>
    </Avatar>
  )
}

function ProjectListTopics({ topics }: { topics: string[] }) {
  if (topics.length === 0) return null
  const visible = topics.slice(0, 2)
  const extra = topics.length - visible.length
  return (
    <HoverCard>
      <HoverCardTrigger delay={10} closeDelay={100} render={<button type="button" className="inline-flex items-center rounded-full border-0 bg-transparent p-0 leading-none outline-none focus-visible:ring-2 focus-visible:ring-ring" />} aria-label={`Project topics: ${topics.join(", ")}`}>
        <AvatarGroup className="items-center">
          {visible.map((topic) => <TopicAvatar key={topic} topic={topic} />)}
          {extra > 0 ? <AvatarGroupCount className="size-8 w-auto min-w-8 px-2 text-sm">+{extra}</AvatarGroupCount> : null}
        </AvatarGroup>
      </HoverCardTrigger>
      <HoverCardContent align="end" className="w-auto min-w-52 border">
        <ul className="flex flex-col gap-2">
          {topics.map((topic) => <li key={topic} className="flex items-center gap-2"><TopicAvatar topic={topic} /><span>{topic}</span></li>)}
        </ul>
      </HoverCardContent>
    </HoverCard>
  )
}

export function ProjectListCard<T extends ProjectListItem>({ project, scope, meta, actions, titleAs = "h3" }: { project: T; scope?: string; meta?: ReactNode; actions?: ReactNode; titleAs?: "h2" | "h3" }) {
  const Title = titleAs
  const topics = project.topics ?? []
  return (
    <Card className="h-full gap-0">
      <CardHeader className={cn("shrink-0 gap-0 overflow-hidden py-0", meta ? "h-6" : "h-4")}>
        {meta ?? <ProjectListMetrics project={project} />}
      </CardHeader>
      <CardContent className="flex min-w-0 flex-1 flex-col pt-4">
        <Title className="line-clamp-1 min-w-0 wrap-break-word text-xl leading-tight font-medium">{project.title}</Title>
        {project.abstract ? <p className="mt-3 line-clamp-3 min-w-0 wrap-break-word text-justify text-sm leading-tight text-muted-foreground">{project.abstract}</p> : null}
      </CardContent>
      <CardFooter className="mt-6 h-9 shrink-0 justify-between gap-4 py-0">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-5">{project.publisher || "\u00a0"}</p>
          <p className="truncate text-xs leading-4 text-muted-foreground">{formatInstitution(project) || "\u00a0"}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ProjectListTopics topics={topics} />
          {actions ?? (scope ? <>
            <ProjectSaveButton projectId={project.id} title={project.title} scope={scope} initialSaved={project.saved} />
            <Link href={`/projects/${project.id}`} aria-label={`Read ${project.title}`} className={buttonVariants({ className: "w-22.25" })}>Read</Link>
          </> : null)}
        </div>
      </CardFooter>
    </Card>
  )
}

export function ProjectList<T extends ProjectListItem>({ projects, scope, className, meta, actions, titleAs = "h3" }: { projects: T[]; scope?: string; className?: string; meta?: (project: T) => ReactNode; actions?: (project: T) => ReactNode; titleAs?: "h2" | "h3" }) {
  return (
    <ul className={cn(projectListGridClassName, className)}>
      {projects.map((project) => (
        <li key={project.id} className="h-full min-w-0">
          <ProjectListCard project={project} scope={scope} meta={meta?.(project)} actions={actions?.(project)} titleAs={titleAs} />
        </li>
      ))}
    </ul>
  )
}
