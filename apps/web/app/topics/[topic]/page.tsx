import { notFound } from "next/navigation"
import { Suspense } from "react"
import { PROJECT_TOPICS } from "@/lib/project-topics.mjs"
import { topicFromSlug, topicSlug } from "@/lib/projects/topic-slug.mjs"
import { TopicClient, TopicPageSkeleton } from "@/components/topics/topic-client"

export function generateStaticParams() {
  return PROJECT_TOPICS.map((topic) => ({ topic: topicSlug(topic) }))
}

// params is URL data: it is read only inside the Suspense boundary below, so every /topics/* link shares
// one App Shell (the topic-shaped skeleton) and navigations stay instant.
async function TopicContent({ params }: { params: PageProps<"/topics/[topic]">["params"] }) {
  const { topic: slug } = await params
  const topic = topicFromSlug(slug)
  if (!topic) notFound()
  return <TopicClient topic={topic} />
}

export default function TopicPage({ params }: PageProps<"/topics/[topic]">) {
  return <Suspense fallback={<TopicPageSkeleton />}><TopicContent params={params} /></Suspense>
}
