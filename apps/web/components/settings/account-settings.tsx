"use client"

import { useState, type FormEvent } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { homeSessionQueryKey, type HomeSession } from "@/components/home/use-home-session"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function AccountSettings({ name, email }: { name: string; email: string }) {
  const queryClient = useQueryClient()
  const [displayName, setDisplayName] = useState(name)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const trimmed = displayName.trim()
  const unchanged = trimmed === name.trim()

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trimmed || trimmed.length > 100 || unchanged) return
    setPending(true)
    setError("")
    try {
      const result = await authClient.updateUser({ name: trimmed })
      if (result.error) {
        setError("Could not save your display name. Please try again.")
        return
      }
      setDisplayName(trimmed)
      // The header and account menu read the name from the cached session.
      queryClient.setQueryData<HomeSession>(homeSessionQueryKey, (current) => current?.user ? { ...current, user: { ...current.user, name: trimmed } } : current)
      void queryClient.invalidateQueries({ queryKey: homeSessionQueryKey })
    } catch {
      setError("Could not save your display name. Please try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-4 rounded-xl border border-border p-5">
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="space-y-2">
        <Label htmlFor="display-name">Display name</Label>
        <Input id="display-name" name="display-name" required maxLength={100} autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="account-email">Email</Label>
        <Input id="account-email" name="email" type="email" readOnly aria-readonly="true" value={email} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending || !trimmed || unchanged}>Save</Button>
      </div>
    </form>
  )
}
