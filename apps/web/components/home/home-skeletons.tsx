import { Skeleton } from "@/components/ui/skeleton"

export function TopicsSkeleton() {
  return <section aria-label="Loading topics" aria-busy="true" className="mb-10">
    <span role="status" className="sr-only">Loading topics</span>
    <div aria-hidden="true" className="grid grid-cols-1 gap-3.25 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="h-15 rounded-[20px]" />)}</div>
  </section>
}
