"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query"
import type { HomeUser } from "@/components/home/account-menu"

export type HomeSession = {
  user: HomeUser | null
  moderationHref?: string
}

export const homeSessionQueryKey = ["home-session"] as const

async function fetchHomeSession(signal: AbortSignal): Promise<HomeSession> {
  const response = await fetch("/api/me", { signal, cache: "no-store" })
  if (response.status === 401) return { user: null, moderationHref: undefined }
  if (!response.ok) throw new Error("Unable to load session.")
  const payload = await response.json() as {
    user?: { id: string; name: string; email: string; image?: string | null }
    moderationHref?: string | null
  }
  const user = payload.user ? { id: payload.user.id, name: payload.user.name, email: payload.user.email, image: payload.user.image } : null
  return { user, moderationHref: payload.moderationHref ?? undefined }
}

// Shared by every screen with the app header. A guest is a successful { user: null } result, not an error,
// so a server failure is never cached as a signed-out session.
export function homeSessionQueryOptions() {
  return queryOptions({
    queryKey: homeSessionQueryKey,
    queryFn: ({ signal }) => fetchHomeSession(signal),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: false,
  })
}

export function useHomeSession() {
  return useQuery(homeSessionQueryOptions())
}

// Client-side replacement for the server redirect on pages that are now static. The APIs behind these
// pages still return 401 for guests, so this only decides where a signed-out visitor ends up.
export function useRequireSignedIn(session: ReturnType<typeof useHomeSession>) {
  const router = useRouter()
  const signedOut = session.isSuccess && !session.data.user
  useEffect(() => {
    if (signedOut) router.replace("/login")
  }, [router, signedOut])
}

// Public project content, identical for every visitor, so it survives an identity change.
const publicQueryRoots: readonly unknown[] = ["project"]

// Drops every user-scoped query when the signed-in identity changes. Pass the next session when it is
// already known (sign-out), so mounted screens switch to it immediately instead of keeping stale data.
export function resetIdentityQueries(queryClient: QueryClient, next?: HomeSession) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== homeSessionQueryKey[0] && !publicQueryRoots.includes(query.queryKey[0]) })
  if (next) queryClient.setQueryData(homeSessionQueryKey, next)
  else queryClient.removeQueries({ queryKey: homeSessionQueryKey })
}
