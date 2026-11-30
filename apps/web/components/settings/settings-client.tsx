"use client"

import { useHomeSession, useRequireSignedIn } from "@/components/home/use-home-session"
import { BackHeader } from "@/components/projects/back-header"
import { AccountSettings } from "@/components/settings/account-settings"
import { NotificationSettings } from "@/components/settings/notification-settings"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function SettingsClient() {
  const session = useHomeSession()
  useRequireSignedIn(session)
  const user = session.data?.user

  return (
    <main className="min-h-dvh bg-background px-5 pb-20 text-foreground">
      <BackHeader title="Settings" />
      <div className="mx-auto mt-12.75 flex w-full max-w-3xl flex-col gap-10">
        {session.isError ? (
          <div role="alert">
            <p className="text-sm text-muted-foreground">Unable to load your session. Please try again.</p>
            <Button className="mt-3" variant="outline" onClick={() => void session.refetch()}>Retry</Button>
          </div>
        ) : user ? (
          <>
            <section className="space-y-3">
              <h2 className="text-base font-medium">Account</h2>
              <AccountSettings key={user.id} name={user.name} email={user.email} />
            </section>
            <section className="space-y-3">
              <h2 className="text-base font-medium">Notification</h2>
              <NotificationSettings scope={user.id} />
            </section>
          </>
        ) : (
          <div aria-busy="true" className="flex flex-col gap-10">
            <span className="sr-only" role="status">Loading settings</span>
            <Skeleton aria-hidden="true" className="h-64 w-full rounded-xl" />
            <Skeleton aria-hidden="true" className="h-96 w-full rounded-xl" />
          </div>
        )}
      </div>
    </main>
  )
}
