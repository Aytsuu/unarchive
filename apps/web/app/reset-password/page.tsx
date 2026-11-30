import { Suspense } from "react"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"

async function ResetContent({ searchParams }: PageProps<"/reset-password">) {
  const query = await searchParams
  const token = typeof query.token === "string" ? query.token : ""
  return <ResetPasswordForm token={token} invalid={query.error === "INVALID_TOKEN"} />
}

export default function ResetPasswordPage(props: PageProps<"/reset-password">) {
  return <Suspense fallback={<main className="min-h-dvh bg-background" />}><ResetContent {...props} /></Suspense>
}
