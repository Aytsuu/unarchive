import { HeaderActions } from "@/components/home/header-actions"
import { BrandLogo } from "@/components/brand/brand-logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export function ModerationHeader({ user, home }: { user: { id: string; name: string; email: string; image?: string | null }; home: string }) {
  return (
    <header className="flex items-center justify-between gap-2 px-3 pt-9.25 sm:gap-4 sm:pl-11.5 sm:pr-8.5">
      <div className="flex min-w-0 items-center gap-3">
        <a href={`${home.replace(/\/$/, "")}/home`} className="text-base font-medium sm:text-xl"><BrandLogo compactOnSmallScreens /></a>
        <Badge variant="secondary">Moderation</Badge>
      </div>
      <HeaderActions user={user} variant="account" linkBase={home} signedOutHref={home} leadingAction={
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" size="icon" render={<a href="/api-keys" aria-label="API keys" />} />}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/icons/key.svg" alt="" width="20.5" height="20.5" className="h-4 w-auto dark:invert" />
          </TooltipTrigger>
          <TooltipContent side="bottom">API keys</TooltipContent>
        </Tooltip>
      } />
    </header>
  )
}
