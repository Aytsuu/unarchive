import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { AccountMenu, type HomeUser } from "@/components/home/account-menu"
import { HomeSearch } from "@/components/home/home-search"
import { InboxDialog } from "@/components/home/inbox-dialog"
import { NotificationsPopover } from "@/components/home/notifications-popover"
import { SavedProjectsPopover } from "@/components/home/saved-projects-popover"
import { buttonVariants } from "@/components/ui/button"

export function HeaderActions({ user, searchControl, variant = "default", linkBase, signedOutHref, leadingAction }: { user: HomeUser | null; searchControl?: ReactNode; moderationHref?: string; variant?: "default" | "account"; linkBase?: string; signedOutHref?: string; leadingAction?: ReactNode }) {
  if (variant === "account") {
    return <div className="flex items-center gap-1 sm:gap-3">
      {leadingAction}
      {user ? <NotificationsPopover linkBase={linkBase} scope={user.id} /> : null}
      {user ? <AccountMenu user={user} avatarClassName="size-9" signedOutHref={signedOutHref} userHomeHref={linkBase ? `${linkBase.replace(/\/$/, "")}/home` : undefined} /> : <nav aria-label="Account" className="flex items-center gap-1 sm:gap-4.5"><Link href="/login" className={buttonVariants({ variant: "ghost", className: "max-sm:px-2" })}>Log in</Link><Link href="/signup" className={buttonVariants({ className: "max-sm:px-2" })}>Get Started</Link></nav>}
    </div>
  }
  return <div className="flex items-center gap-1 sm:gap-3">
    {user && <Link href="/publish" aria-label="Publish" className={buttonVariants({ className: "gap-2.5 max-sm:size-9 max-sm:p-0" })}><Image src="/assets/icons/publish/archive.svg" alt="" width={16} height={16} className="brightness-0 invert" /><span className="hidden sm:inline">Publish</span></Link>}
    {searchControl ?? (user && <HomeSearch search="" projects={[]} />)}
    {user && <>
      <InboxDialog scope={user.id} />
      <SavedProjectsPopover scope={user.id} />
      <NotificationsPopover scope={user.id} />
    </>}
    {user ? <AccountMenu user={user} avatarClassName="size-9" /> : <nav aria-label="Account" className="flex items-center gap-1 sm:gap-4.5"><Link href="/login" className={buttonVariants({ variant: "ghost", className: "max-sm:px-2" })}>Log in</Link><Link href="/signup" className={buttonVariants({ className: "max-sm:px-2" })}>Get Started</Link></nav>}
  </div>
}
