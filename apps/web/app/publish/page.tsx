import { headers } from "next/headers"
import { connection } from "next/server"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { PageSkeleton } from "@/components/page-skeleton"
import { PublishForm } from "@/components/publish/publish-form"
import { auth } from "@/lib/auth"

async function PublishContent() {
  await connection()
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/login")

  return <PublishForm />
}

export default function PublishPage() {
  return <Suspense fallback={<PageSkeleton label="Loading publish form" />}><PublishContent /></Suspense>
}
