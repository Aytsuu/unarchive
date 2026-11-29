"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Switch } from "@/components/ui/switch"
import type { EmailPreferenceKey } from "@/lib/notifications/policy"

type Preferences = { email: Record<EmailPreferenceKey, boolean>; essentialSecurityEmail: true }
const options: { key: EmailPreferenceKey; label: string; description: string }[] = [
  { key: "projectReferences", label: "Project references", description: "Email when another project references yours. Off until you turn it on." },
  { key: "projectStars", label: "Project stars", description: "Email when someone stars your project. Off until you turn it on." },
  { key: "publishApproved", label: "Publication approved", description: "Email when your project is approved and published. On by default." },
  { key: "revisionRequested", label: "Revisions requested", description: "Email when a submission needs revisions. On by default." },
  { key: "productAnnouncements", label: "Product announcements", description: "Occasional notes about What’s New. Off until you turn it on." },
  { key: "whatsNew", label: "What’s New releases", description: "Optional email when a release note is published. Off until you turn it on." },
]

export function NotificationSettings({ scope }: { scope: string }) {
  const queryClient = useQueryClient()
  const queryKey = ["notification-preferences", scope] as const
  const query = useQuery({
    queryKey,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }): Promise<Preferences> => {
      const response = await fetch("/api/notifications/preferences", { signal, cache: "no-store" })
      if (!response.ok) throw new Error("Unable to load notification settings.")
      const payload = await response.json() as { success?: boolean; data?: Preferences }
      if (!payload.success || !payload.data) throw new Error("Unable to load notification settings.")
      return payload.data
    },
  })
  const mutation = useMutation({
    mutationFn: async ({ key, checked }: { key: EmailPreferenceKey; checked: boolean }) => {
      const response = await fetch("/api/notifications/preferences", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: { [key]: checked } }) })
      if (!response.ok) throw new Error("Unable to save notification settings.")
    },
    onMutate: async ({ key, checked }) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<Preferences>(queryKey)
      if (previous) queryClient.setQueryData<Preferences>(queryKey, { ...previous, email: { ...previous.email, [key]: checked } })
      return { key, previous: previous?.email[key] }
    },
    onError: (_error, _request, context) => {
      if (!context || context.previous === undefined) return
      queryClient.setQueryData<Preferences>(queryKey, (current) => current ? { ...current, email: { ...current.email, [context.key]: context.previous! } } : current)
    },
  })
  const preferences = query.data ?? null
  const error = mutation.isError ? "Unable to save notification settings." : query.isError ? "Unable to load notification settings." : ""

  function update(key: EmailPreferenceKey, checked: boolean) {
    if (!preferences) return
    mutation.mutate({ key, checked })
  }

  return (
    <div className="space-y-4 rounded-xl border border-border p-5">
      <p className="text-sm text-muted-foreground">In-app notifications stay on. Choose which optional emails you receive. In-app history is kept for 90 days.</p>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Account security</p>
          <p className="text-sm text-muted-foreground">Security emails are always sent and cannot be turned off.</p>
        </div>
        <Switch checked disabled aria-label="Account security email, always on" />
      </div>
      {options.map((option) => (
        <div key={option.key} className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium">{option.label}</p>
            <p className="text-sm text-muted-foreground">{option.description}</p>
          </div>
          <Switch checked={preferences?.email[option.key] ?? false} disabled={!preferences} aria-label={option.label} onCheckedChange={(checked) => update(option.key, checked)} />
        </div>
      ))}
    </div>
  )
}
