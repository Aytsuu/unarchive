import { connection } from "next/server"
import { Suspense } from "react"
import { requireModerator } from "../../lib/gate"
import { ApiKeysPage } from "../../components/api-keys-page"

async function ApiKeysContent() {
  await connection()
  await requireModerator()
  return <ApiKeysPage />
}

export default function Page() {
  return <Suspense fallback={<main className="min-h-dvh bg-background" />}><ApiKeysContent /></Suspense>
}
