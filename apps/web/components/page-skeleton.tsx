import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "cn"

// Route-level fallback for server-rendered pages: header row plus content blocks, instead of a blank screen.
export function PageSkeleton({ label, wide = false }: { label: string; wide?: boolean }) {
  return (
    <main className="min-h-dvh bg-background px-5 pb-20" aria-busy="true">
      <span className="sr-only" role="status">{label}</span>
      <div aria-hidden="true" className="flex items-center gap-2 pt-9.25 sm:gap-5.25 sm:px-2.5">
        <Skeleton className="size-9 rounded-full" />
        <Skeleton className="h-6 w-40" />
      </div>
      <div aria-hidden="true" className={cn("mx-auto mt-12.75 flex w-full flex-col gap-4", wide ? "max-w-341.5" : "max-w-3xl")}>
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-6 h-64 w-full rounded-xl" />
      </div>
    </main>
  )
}
