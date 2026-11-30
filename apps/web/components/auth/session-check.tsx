"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { homeSessionQueryKey, homeSessionQueryOptions, type HomeSession } from "@/components/home/use-home-session"

type CheckState = "checking" | "guest" | "unavailable"

export function SessionCheck({ children, returnTo }: { children: ReactNode; returnTo?: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  // A cached guest session shows the form straight away; the check below still runs once on mount.
  const [state, setState] = useState<CheckState>(() => queryClient.getQueryData<HomeSession>(homeSessionQueryKey)?.user === null ? "guest" : "checking")

  useEffect(() => {
    let active = true
    // fetchQuery (not useQuery) so this stays a one-time check: later cache resets during sign-in or
    // signup must not unmount the form or trigger a second redirect.
    queryClient.fetchQuery({ ...homeSessionQueryOptions(), staleTime: 0 }).then((session) => {
      if (!active) return
      if (!session.user) {
        setState("guest")
        return
      }
      if (returnTo) window.location.replace(returnTo)
      else router.replace("/home")
    }).catch(() => {
      if (active) setState("unavailable")
    })
    return () => { active = false }
  }, [queryClient, returnTo, router])

  if (state === "checking") {
    return <main className="min-h-dvh bg-background" aria-busy="true"><p className="sr-only" role="status">Checking your session…</p></main>
  }

  return (
    <>
      {state === "unavailable" && <p role="status" className="px-5 pt-4 text-center text-sm text-muted-foreground">Could not check your session. You can still continue below.</p>}
      {children}
    </>
  )
}
