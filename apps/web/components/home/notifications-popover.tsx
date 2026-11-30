"use client"

import Link from "next/link"
import { useState } from "react"
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { notificationPopoverPhase } from "@/lib/home/popover-phase"
import { notificationReceivedLabel } from "@/lib/notifications/received-label"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const notificationFilters = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "action-required", label: "Action Required" },
] as const

type Filter = (typeof notificationFilters)[number]["value"]
type NotificationItem = {
  id: string
  title: string
  body: string
  createdAt: string
  readAt: string | null
  updatedAt: string
  target: { type: "project" | "submission"; id: string } | null
  group: { count: number } | null
}
type NotificationList = { notifications: NotificationItem[]; unreadCount: number; nextCursor: string | null; cutoff: string }
const emptyMessage = "You haven’t received any notifications yet"

function NotificationsEmptyState() {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[31px]">
      <span className="relative size-[76px] shrink-0" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/icons/notification-snooze.svg" alt="" width="63.3341" height="68.0889" className="absolute top-[5.21%] left-[8.33%] max-w-none dark:invert" />
      </span>
      <p className="text-center text-sm leading-[18px] font-normal text-[#67787c]">{emptyMessage}</p>
    </div>
  )
}

function notificationHref(target: NonNullable<NotificationItem["target"]>, linkBase?: string) {
  const path = target.type === "submission" ? `/submissions/${target.id}` : `/projects/${target.id}`
  return linkBase ? `${linkBase.replace(/\/$/, "")}${path}` : path
}

function NotificationCard({ item, linkBase, onOpen }: { item: NotificationItem; linkBase?: string; onOpen: () => void }) {
  const received = notificationReceivedLabel(item.createdAt)
  const body = (
    <>
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{item.title}</p>
        <p className="mt-1 text-sm text-[#67787c]">{item.body}</p>
        {received ? <time dateTime={item.createdAt} className="mt-3 block text-xs leading-[18px] text-[#67787c]">{received}</time> : null}
      </div>
      {item.readAt ? null : <span className="relative size-2.5 shrink-0"><span className="absolute inset-0 rounded-full bg-primary" aria-hidden="true" /><span className="sr-only">Unread</span></span>}
    </>
  )
  const className = "flex items-center justify-between gap-3 rounded-[20px] border p-4 text-left"
  if (!item.target) return <div className={className}>{body}</div>
  const href = notificationHref(item.target, linkBase)
  const linkClassName = `${className} transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring`
  if (linkBase) return <a href={href} className={linkClassName} onClick={onOpen}>{body}</a>
  return <Link href={href} className={linkClassName} onClick={onOpen}>{body}</Link>
}

async function fetchNotifications({ filter, cursor, summary, signal }: { filter: Filter; cursor?: string | null; summary?: boolean; signal: AbortSignal }): Promise<NotificationList> {
  const params = new URLSearchParams({ filter })
  if (cursor) params.set("cursor", cursor)
  if (summary) params.set("summary", "1")
  const response = await fetch(`/api/notifications?${params}`, { signal, cache: "no-store" })
  if (!response.ok) throw new Error("Unable to load notifications.")
  const payload = await response.json() as { success?: boolean; data?: NotificationList }
  if (!payload.success || !payload.data) throw new Error("Unable to load notifications.")
  return payload.data
}

// Polling cadence for the unread badge and the open list. Cached per user, so page navigations reuse it.
const notificationRefresh = 30_000

export function NotificationsPopover({ linkBase, scope }: { linkBase?: string; scope: string }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>("all")
  const summary = useQuery({
    queryKey: ["notifications", scope, "summary"],
    queryFn: ({ signal }) => fetchNotifications({ filter: "all", summary: true, signal }),
    staleTime: notificationRefresh,
    gcTime: 30 * 60 * 1000,
    // While the popover is open the list query carries the unread count, so the summary pauses.
    refetchInterval: open ? false : notificationRefresh,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })
  const list = useInfiniteQuery({
    queryKey: ["notifications", scope, "list", filter],
    queryFn: ({ pageParam, signal }) => fetchNotifications({ filter, cursor: pageParam, signal }),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: notificationRefresh,
    gcTime: 30 * 60 * 1000,
    refetchInterval: open ? notificationRefresh : false,
    refetchIntervalInBackground: false,
    enabled: open,
  })
  const markRead = useMutation({
    mutationFn: async (body: { id: string } | { all: true; cutoff: string }) => {
      const response = await fetch("/api/notifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      if (!response.ok) throw new Error("Unable to update notifications.")
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["notifications", scope] }),
  })

  const firstPage = list.data?.pages[0]
  const items = list.data?.pages.flatMap((page) => page.notifications) ?? []
  const unread = (open ? firstPage?.unreadCount : undefined) ?? summary.data?.unreadCount ?? 0
  const cutoff = firstPage?.cutoff ?? summary.data?.cutoff
  const phase = notificationPopoverPhase({ open, listed: list.data !== undefined, failed: list.isError || markRead.isError, count: items.length })

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <PopoverTrigger render={<TooltipTrigger render={<Button type="button" variant="outline" size="icon" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} />} />}>
          <span aria-hidden="true" className="relative flex size-6 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/icons/notification.svg" alt="" className="h-4 w-auto dark:invert" />
            {unread > 0 ? <span className="absolute top-0.5 right-0.5 size-2 rounded-full bg-primary" /> : null}
          </span>
        </PopoverTrigger>
        <TooltipContent side="bottom">Notifications</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="flex h-[min(44rem,calc(100vh-4rem))] w-[min(27.6875rem,calc(100vw-2rem))] max-w-[27.6875rem] flex-col gap-0 overflow-hidden rounded-[20px] border p-0 px-5 pt-5 pb-0 shadow-2xl">
        <PopoverHeader className="shrink-0 gap-0">
          <div className="flex items-center justify-between gap-3">
            <PopoverTitle className="text-sm leading-[18px] font-medium">Notifications</PopoverTitle>
            {unread > 0 && cutoff ? <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" disabled={markRead.isPending} onClick={() => markRead.mutate({ all: true, cutoff })}>Mark all read</Button> : null}
          </div>
          <PopoverDescription className="sr-only">{phase === "empty" ? emptyMessage : phase === "loading" ? "Loading notifications" : "Recent notifications"}</PopoverDescription>
        </PopoverHeader>
        <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)} className="mt-6 min-h-0 flex-1 gap-0">
          <TabsList className="grid h-6 w-full grid-cols-3 gap-0 rounded-none bg-transparent p-0 group-data-horizontal/tabs:h-6">
            {notificationFilters.map((item) => (
              <TabsTrigger key={item.value} value={item.value} className="h-6 rounded-full border-0 bg-transparent px-0 py-0 text-sm leading-[18px] font-normal text-[#67787c] shadow-none after:hidden hover:text-[#67787c] data-active:bg-[#eee] data-active:text-[#6f677c] data-active:shadow-none data-active:hover:bg-[#eee] data-active:hover:text-[#6f677c]">
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="relative min-h-0 flex-1">
            {notificationFilters.map((item) => (
              <TabsContent key={item.value} value={item.value} className="flex h-full min-h-0 flex-col pt-4 outline-none">
                {phase === "loading" ? <div role="status" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-3"><p className="sr-only">Loading notifications</p><Skeleton className="h-24 w-full rounded-[20px]" /><Skeleton className="h-24 w-full rounded-[20px]" /><Skeleton className="h-24 w-full rounded-[20px]" /></div> : phase === "error" ? <div role="alert" className="py-6 text-center"><p className="text-sm text-destructive">Unable to load notifications.</p><Button type="button" variant="secondary" size="sm" className="mt-2" onClick={() => { markRead.reset(); void list.refetch() }}>Try again</Button></div> : phase === "empty" ? <NotificationsEmptyState /> : (
                  <ScrollArea className="-mx-5 h-full min-h-0 flex-1 overflow-hidden">
                    <div className="px-5">
                      <ul className="flex flex-col gap-3">
                        {items.map((item) => <li key={item.id}><NotificationCard item={item} linkBase={linkBase} onOpen={() => { setOpen(false); if (!item.readAt) markRead.mutate({ id: item.id }) }} /></li>)}
                      </ul>
                      {list.hasNextPage ? <Button type="button" variant="ghost" size="sm" className="mt-3" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>Load more</Button> : null}
                    </div>
                  </ScrollArea>
                )}
              </TabsContent>
            ))}
          </div>
        </Tabs>
        <p className="shrink-0 py-3 text-center text-xs text-[#67787c]">Notifications are kept for 90 days.</p>
      </PopoverContent>
    </Popover>
  )
}
