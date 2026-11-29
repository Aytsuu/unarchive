import { projectListGridClassName } from "@/components/projects/project-list"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "cn"

export function ProjectListSkeleton({ card = false }: { card?: boolean }) {
  return <section aria-label="Loading projects" className="mt-14" aria-busy="true">
    <Skeleton aria-hidden="true" className="h-5 w-20" />
    <span className="sr-only" role="status">Loading projects</span>
    <div aria-hidden="true" className={cn("mt-3.75", projectListGridClassName)}>
      {Array.from({ length: 4 }, (_, index) => {
        const item = (
          <>
            <CardHeader className="h-4 shrink-0 gap-0 py-0"><Skeleton className="h-3 w-40" /></CardHeader>
            <CardContent className="flex min-w-0 flex-1 flex-col pt-4">
              <Skeleton className="h-7 w-4/5" />
              <Skeleton className="mt-3 h-4 w-full" /><Skeleton className="mt-2 h-4 w-full" /><Skeleton className="mt-2 h-4 w-4/5" />
            </CardContent>
            <CardFooter className="mt-6 h-9 shrink-0 justify-between gap-4 py-0">
              <div><Skeleton className="h-4 w-28" /><Skeleton className="mt-1 h-3 w-40" /></div>
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2"><Skeleton className="size-8 rounded-full" /><Skeleton className="size-8 rounded-full" /></div>
                <Skeleton className="h-9 w-22.25 rounded-full" />
              </div>
            </CardFooter>
          </>
        )
        return <div key={index} className="h-full">{card ? <Card className="h-full gap-0">{item}</Card> : <div className="flex h-full flex-col">{item}</div>}</div>
      })}
    </div>
  </section>
}
