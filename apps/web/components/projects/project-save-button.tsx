"use client"

import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import { Button, buttonVariants } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { patchSavedFlag } from "@/components/projects/listing-cache"
import { patchProjectMetrics } from "@/components/projects/project-queries"

type SavePayload = { data?: { saved?: unknown } }

async function readSaved(response: Response): Promise<boolean> {
  if (!response.ok) throw new Error("Unable to update saved projects.")
  const payload: SavePayload = await response.json()
  if (typeof payload.data?.saved !== "boolean") throw new Error("Unable to update saved projects.")
  return payload.data.saved
}

function SaveGlyph({ saved }: { saved: boolean }) {
  return <span aria-hidden="true" className={`block h-3.5 w-3 bg-current mask-contain mask-center mask-no-repeat ${saved ? "text-[#FFE100] mask-[url('/assets/icons/bookmark-save-filled.svg')]" : "mask-[url('/assets/icons/bookmark-save.svg')] text-foreground"}`} />
}

function GuestSaveLink({ title, compact, variant = "compact" }: { title: string; compact?: boolean; variant?: "compact" | "hero" }) {
  const isCompact = variant === "compact" || compact === true
  if (isCompact) {
    return (
      <Link href="/login" aria-label={`Save ${title}`} title={`Save ${title}`} className={cn(buttonVariants({ size: "icon-xs", variant: "outline" }), "size-7 border border-border")}>
        <SaveGlyph saved={false} />
      </Link>
    )
  }
  return (
    <Link
      href="/login"
      aria-label={`Save ${title}`}
      title={`Save ${title}`}
      className={cn(
        buttonVariants({ variant: "outline", size: "default" }),
        "max-sm:px-0 max-sm:size-9 max-sm:pl-0"
      )}
    >
      <SaveGlyph saved={false} />
      <span className="max-sm:hidden">Save</span>
    </Link>
  )
}

export function ProjectSaveButton({
  projectId,
  title,
  scope,
  initialSaved,
  compact = false,
  variant = "compact",
}: {
  projectId: string
  title: string
  scope: string
  initialSaved?: boolean
  compact?: boolean
  variant?: "compact" | "hero"
}) {
  if (scope === "guest") return <GuestSaveLink title={title} compact={compact} variant={variant} />
  return <AuthenticatedSaveButton projectId={projectId} title={title} scope={scope} initialSaved={initialSaved} compact={compact} variant={variant} />
}

function AuthenticatedSaveButton({
  projectId,
  title,
  scope,
  initialSaved,
  compact,
  variant = "compact",
}: {
  projectId: string
  title: string
  scope: string
  initialSaved?: boolean
  compact?: boolean
  variant?: "compact" | "hero"
}) {
  const queryClient = useQueryClient()
  const key = ["project-saved", scope, projectId] as const
  const query = useQuery({
    queryKey: key,
    initialData: initialSaved,
    // Lists seed this flag from their own response (listing-cache.ts), so a long window is safe.
    staleTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => readSaved(await fetch(`/api/projects/${projectId}/saved`, { signal, cache: "no-store" })),
  })
  const mutation = useMutation({
    mutationFn: async ({ wasSaved }: { wasSaved: boolean; announce: boolean }) => readSaved(await fetch(`/api/projects/${projectId}/saved`, { method: wasSaved ? "DELETE" : "PUT" })),
    onMutate: async ({ wasSaved }) => {
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, !wasSaved)
      return wasSaved
    },
    onError: (_error, _request, previous) => {
      queryClient.setQueryData(key, previous)
      toast.add({ title: "Could not update saved project.", description: title })
    },
    onSuccess: (saved, { announce }) => {
      queryClient.setQueryData(key, saved)
      patchSavedFlag(queryClient, scope, projectId, saved)
      patchProjectMetrics(queryClient, scope, projectId, { saved })
      if (!announce) return
      const id = toast.add({
        title: saved ? "Saved" : "Removed from saved",
        description: title,
        actionProps: {
          type: "button",
          children: "Undo",
          onClick: () => {
            toast.close(id)
            mutation.mutate({ wasSaved: saved, announce: false })
          },
        },
      })
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key })
      void queryClient.invalidateQueries({ queryKey: ["saved-projects", scope] })
    },
  })
  const saved = query.data === true
  const label = query.isError ? `Retry loading saved status for ${title}` : saved ? `Remove ${title} from saved projects` : `Save ${title}`
  const isCompact = variant === "compact" || compact === true

  if (isCompact) {
    return (
      <Button
        type="button"
        size={compact ? "icon-xs" : "icon"}
        variant={saved ? "secondary" : "outline"}
        aria-label={label}
        aria-pressed={saved}
        title={label}
        disabled={query.isPending || mutation.isPending}
        onClick={() => {
          if (query.isError) {
            void query.refetch().then((result) => { if (result.isError) toast.add({ title: "Could not update saved project.", description: title }) })
            return
          }
          mutation.mutate({ wasSaved: saved, announce: true })
        }}
        className={compact ? "size-7 border border-border" : "border-border"}
      >
        <SaveGlyph saved={saved} />
      </Button>
    )
  }

  return (
    <Button
      type="button"
      size="default"
      variant={saved ? "secondary" : "outline"}
      aria-label={label}
      aria-pressed={saved}
      title={label}
      disabled={query.isPending || mutation.isPending}
      onClick={() => {
        if (query.isError) {
          void query.refetch().then((result) => { if (result.isError) toast.add({ title: "Could not update saved project.", description: title }) })
          return
        }
        mutation.mutate({ wasSaved: saved, announce: true })
      }}
      className="max-sm:px-0 max-sm:size-9 max-sm:pl-0"
    >
      <SaveGlyph saved={saved} />
      <span className="max-sm:hidden">{saved ? "Saved" : "Save"}</span>
    </Button>
  )
}
