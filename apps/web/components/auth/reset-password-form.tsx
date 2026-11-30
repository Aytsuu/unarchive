"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { BrandLogo } from "@/components/brand/brand-logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function ResetPasswordForm({ token, invalid }: { token: string; invalid: boolean }) {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const usable = Boolean(token) && !invalid

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !usable) return
    if (password !== confirm) {
      setError("The passwords do not match.")
      return
    }
    setError("")
    setPending(true)
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ newPassword: password, token }),
      })
      if (!response.ok) {
        setPassword("")
        setConfirm("")
        setError("This reset link is invalid or has expired. Request a new one.")
        return
      }
      setPassword("")
      router.replace("/login?reset=1")
    } catch {
      setError("Unable to reset your password right now. Please try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center bg-background px-5 pb-12 pt-20 text-foreground sm:pt-53">
      <Link href="/" className="text-xl font-medium leading-10 focus-visible:outline-2 focus-visible:outline-ring"><BrandLogo /></Link>
      <div className="mt-12.75 w-full max-w-60">
        <h1 className="text-center text-xl font-medium">Choose a new password</h1>
        {usable ? (
          <form onSubmit={reset} className="mt-6">
            <div className="space-y-3.75">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" name="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="text-sm" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm password</Label>
                <Input id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Repeat your password" className="text-sm" />
              </div>
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
            <Button type="submit" className="mt-10 w-full" disabled={pending}>{pending ? "Saving…" : "Reset password"}</Button>
          </form>
        ) : (
          <p role="alert" className="mt-6 text-sm text-destructive">This reset link is invalid or has expired. Request a new one.</p>
        )}
        <p className="mt-8 text-center text-sm font-medium"><Link href={usable ? "/login" : "/forgot-password"} className="focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{usable ? "Back to sign in" : "Request a new link"}</Link></p>
      </div>
    </main>
  )
}
