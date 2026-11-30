"use client"

import Link from "next/link"
import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { cn } from "cn"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { authClient } from "@/lib/auth-client"
import { useTheme, type ThemeChoice } from "@/components/theme/theme-provider"
import { resetIdentityQueries } from "@/components/home/use-home-session"

export type HomeUser = { id: string; name: string; email: string; image?: string | null }

const themes = ["dark", "light", "system"] as const satisfies readonly ThemeChoice[]

function MenuIcon({ src }: { src: string }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-4 w-auto dark:invert" />
    </span>
  )
}

export function AccountMenu({ user, avatarClassName, signedOutHref = "/home", userHomeHref }: { user: HomeUser; avatarClassName?: string; signedOutHref?: string; userHomeHref?: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { theme, setTheme } = useTheme()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState(false)
  const [pending, setPending] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [verifiedModeration, setVerifiedModeration] = useState<{ userId: string; href: string } | undefined>()
  const busy = useRef(false)
  const menuGeneration = useRef(0)

  useEffect(() => {
    if (!menuOpen || userHomeHref) return
    const controller = new AbortController()
    const generation = menuGeneration.current
    void fetch("/api/me", { cache: "no-store", signal: controller.signal })
      .then(async (response) => response.ok ? response.json() : null)
      .then((session) => {
        if (!controller.signal.aborted && generation === menuGeneration.current && session?.user?.id === user.id && typeof session.moderationHref === "string") {
          setVerifiedModeration({ userId: user.id, href: session.moderationHref })
        }
      })
      .catch(() => { if (!controller.signal.aborted) console.error("Could not verify moderator access") })
    return () => controller.abort()
  }, [menuOpen, user.id, userHomeHref])

  function requestSignOut() {
    setError(false)
    setConfirmOpen(true)
  }

  async function signOut() {
    if (busy.current) return
    busy.current = true
    setError(false)
    setPending(true)
    try {
      const result = await authClient.signOut()
      if (result.error) {
        setError(true)
        return
      }
      resetIdentityQueries(queryClient, { user: null })
      if (/^https?:\/\//.test(signedOutHref)) {
        window.location.assign(signedOutHref)
        return
      }
      router.replace(signedOutHref)
      router.refresh()
    } catch {
      setError(true)
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return (
    <div className="relative flex items-center">
      <DropdownMenu open={menuOpen} onOpenChange={(open) => { menuGeneration.current += 1; setVerifiedModeration(undefined); setMenuOpen(open) }}>
        <Tooltip>
          <DropdownMenuTrigger
            render={
              <TooltipTrigger
                aria-label="Account"
                className="inline-flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
            }
          >
            <Avatar className={cn("after:border-0", avatarClassName)}>
              {user.image && <AvatarImage src={user.image} alt="" />}
              <AvatarFallback>
                <span aria-hidden="true" className="flex size-6 items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/icons/user.svg" alt="" className="h-4 w-auto dark:invert" />
                </span>
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <TooltipContent side="bottom">Account</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-56 border">
          <DropdownMenuGroup>
            {!userHomeHref && <DropdownMenuItem render={<Link href="/my-projects" />}>
              <MenuIcon src="/assets/icons/books.svg" />
              My projects
            </DropdownMenuItem>}
            {(userHomeHref || (verifiedModeration?.userId === user.id && verifiedModeration.href)) && <DropdownMenuItem render={<a href={userHomeHref || verifiedModeration?.href} />}>
              <MenuIcon src="/assets/icons/page-switch.svg" />
              {userHomeHref ? "User page" : "Moderator page"}
            </DropdownMenuItem>}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <MenuIcon src="/assets/icons/theme.svg" />
                Theme: {theme}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent side="right" sideOffset={8} align="start" className="min-w-36 border">
                <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as ThemeChoice)}>
                  {themes.map((choice) => (
                    <DropdownMenuRadioItem key={choice} value={choice} className="data-checked:text-muted-foreground">
                      {choice}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            {!userHomeHref && <DropdownMenuItem render={<Link href="/settings" />}>
              <MenuIcon src="/assets/icons/settings.svg" />
              Settings
            </DropdownMenuItem>}
            <DropdownMenuItem onClick={requestSignOut}>
              <MenuIcon src="/assets/icons/sign-out.svg" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmOpen} onOpenChange={(next) => { if (!busy.current) { setConfirmOpen(next); if (!next) setError(false) } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out?</AlertDialogTitle>
            <AlertDialogDescription>You will need to sign in again to use this account.</AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">Could not sign out. Please try again.</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction type="button" variant="destructive" disabled={pending} onClick={() => void signOut()}>{pending ? "Signing out…" : "Sign out"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
