"use client"

import Link from "next/link"
import { useState, type FormEvent } from "react"
import { BrandLogo } from "@/components/brand/brand-logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { serviceErrorMessage, signInErrorMessage } from "@/lib/auth/sign-in-message"

function requestError(status: number, code?: string, message?: string) {
  if (code === "RESET_PASSWORD_DISABLED") return "Password reset is unavailable right now. Please try again later."
  if (status === 429) return signInErrorMessage({ status, code, message })
  if (status === 403 || status >= 500) return serviceErrorMessage
  return "Unable to send a reset link right now. Please try again."
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("")
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState("")

  async function requestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError("")
    setPending(true)
    try {
      const response = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), redirectTo: "/reset-password" }),
      })
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null)
        const code = payload && typeof payload === "object" && "code" in payload && typeof payload.code === "string" ? payload.code : undefined
        const message = payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string" ? payload.message : undefined
        setError(requestError(response.status, code, message))
        return
      }
      setSent(true)
    } catch {
      setError(serviceErrorMessage)
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center bg-background px-5 pb-12 pt-20 text-foreground sm:pt-53">
      <Link href="/" className="text-xl font-medium leading-10 focus-visible:outline-2 focus-visible:outline-ring"><BrandLogo /></Link>
      <div className="mt-12.75 w-full max-w-60">
        <h1 className="text-center text-xl font-medium">Reset your password</h1>
        {sent ? (
          <p role="status" className="mt-6 text-sm text-muted-foreground">If an account uses that email, a reset link is on its way.</p>
        ) : (
          <form onSubmit={requestReset} className="mt-6">
            <div className="space-y-2">
              <Label htmlFor="reset-email">Email</Label>
              <Input id="reset-email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@university.edu" className="text-sm" />
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
            <Button type="submit" className="mt-10 w-full" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</Button>
          </form>
        )}
        <p className="mt-8 text-center text-sm font-medium"><Link href="/login" className="focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Back to sign in</Link></p>
      </div>
    </main>
  )
}
