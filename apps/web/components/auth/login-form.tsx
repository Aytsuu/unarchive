"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useState, type FormEvent } from "react"
import { BrandLogo } from "@/components/brand/brand-logo"
import { AuthLegalNotice } from "@/components/legal/auth-legal-notice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { serviceErrorMessage, signInErrorMessage } from "@/lib/auth/sign-in-message"
import { authClient } from "@/lib/auth-client"
import { resetIdentityQueries } from "@/components/home/use-home-session"

export function LoginForm({ oauthError, verified, passwordReset, returnTo }: { oauthError?: string; verified: boolean; passwordReset?: boolean; returnTo?: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(oauthError === "signup_disabled"
    ? "This google account is not registered"
    : oauthError === "account_not_linked"
      ? "Google could not be linked to this account. Verify the account email, then try again or sign in with your existing credentials."
      : oauthError ? "Google sign-in was cancelled or could not be completed. Please try again." : "")

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setPending(true)
    const address = email.trim()
    try {
      const result = await authClient.signIn.email({ email: address, password })
      if (result.error) {
        if (result.error.code === "EMAIL_NOT_VERIFIED") {
          await openVerification(address)
          return
        }
        setError(signInErrorMessage(result.error))
        return
      }
      setPassword("")
      resetIdentityQueries(queryClient)
      if (returnTo) {
        window.location.assign(returnTo)
        return
      }
      router.replace("/home")
      router.refresh()
    } catch {
      setError(serviceErrorMessage)
    } finally {
      setPending(false)
    }
  }

  async function openVerification(address: string) {
    try { sessionStorage.setItem("verification-email", address) } catch {
      setError("Your browser could not save verification details. Enable session storage and try again.")
      return
    }
    try {
      let retryAfter = 0
      const sent = await authClient.emailOtp.sendVerificationOtp({
        email: address,
        type: "email-verification",
        fetchOptions: {
          onError(context) {
            retryAfter = Number(context.response.headers.get("Retry-After") ?? context.response.headers.get("X-Retry-After")) || 0
          },
        },
      })
      const wait = !sent.error ? 3 * 60 : sent.error.status === 429 && retryAfter > 0 ? Math.min(retryAfter, 86400) : 0
      if (wait > 0) {
        sessionStorage.setItem(`verification-resend-until:${address.toLowerCase()}`, String(Date.now() + wait * 1000))
        sessionStorage.setItem(`verification-resend-version:${address.toLowerCase()}`, "2")
      }
    } catch { /* The verification page can request another code. */ }
    router.replace("/verify-email")
  }

  async function signInWithGoogle() {
    setError("")
    setPending(true)
    try {
      const result = await authClient.signIn.social({ provider: "google", callbackURL: "/home", errorCallbackURL: "/login?oauth_error=1", disableRedirect: true })
      const authorizationUrl = result.data?.url ? new URL(result.data.url) : null
      if (result.error || authorizationUrl?.protocol !== "https:" || authorizationUrl.hostname !== "accounts.google.com") {
        setError("Google sign-in could not be started. Please try again.")
      } else {
        window.location.replace(authorizationUrl.href)
      }
    } catch {
      setError("Google sign-in could not be started. Please try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center bg-background px-5 pb-12 pt-20 text-foreground sm:pt-53">
      <Link href="/" className="text-xl font-medium leading-10 focus-visible:outline-2 focus-visible:outline-ring"><BrandLogo /></Link>
      <div className="mt-12.75 w-full max-w-60">
        {verified && <p role="status" className="mb-4 text-sm text-muted-foreground">Email verified. You can now sign in.</p>}
        {passwordReset && <p role="status" className="mb-4 text-sm text-muted-foreground">Password updated. You can now sign in.</p>}
        <Button type="button" variant="outline" className="w-full" onClick={signInWithGoogle} disabled={pending}>
          <Image src="/assets/icons/google.svg" alt="" width={32} height={32} className="size-4" />
          Continue with Google
        </Button>
        <div className="my-6 flex items-center gap-3 text-muted-foreground">
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
          <span className="font-mono text-xs">OR</span>
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
        </div>
        <form onSubmit={signIn}>
          <div className="space-y-3.75">
            <div className="space-y-2"><Label htmlFor="login-email">Email</Label><Input id="login-email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@university.edu" className="text-sm" /></div>
            <div className="space-y-2">
              <Label htmlFor="login-password">Password</Label>
              <Input id="login-password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" className="text-sm" />
            </div>
          </div>
          <div className="mt-2 flex justify-end">
            <Link href="/forgot-password" className="text-sm font-medium focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Forgot password?</Link>
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <Button type="submit" className="mt-10 w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
        </form>
      </div>
      <AuthLegalNotice className="mt-11.75" />
      <p className="mt-12.5 text-sm font-medium">Need an account?{"  "}<Link href="/signup" replace className="focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Sign up</Link></p>
    </main>
  )
}
