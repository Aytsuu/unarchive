import { headers } from "next/headers"
import { connection } from "next/server"
import { cache } from "react"
import { Suspense } from "react"
import { auth } from "@/lib/auth"
import { LandingAccountNav, LandingEarlyAccessNotice, LandingGetStarted, LandingPage } from "@/components/landing/landing-page"
import { earlyAccessEnabled } from "@/lib/early-access"

const signedIn = cache(async () => {
  await connection()
  const session = await auth.api.getSession({ headers: await headers() })
  return Boolean(session)
})

async function SessionAccount() {
  return <LandingAccountNav signedIn={await signedIn()} />
}

async function SessionGetStarted() {
  return <LandingGetStarted signedIn={await signedIn()} />
}

export default function Home() {
  return (
    <LandingPage
      account={earlyAccessEnabled() ? <LandingEarlyAccessNotice /> : <Suspense fallback={<LandingAccountNav signedIn={false} />}><SessionAccount /></Suspense>}
      getStarted={<Suspense fallback={<LandingGetStarted signedIn={false} />}><SessionGetStarted /></Suspense>}
    />
  )
}
