"use client"

import Link from "next/link"
import { useCallback, useEffect, useState, type FormEvent } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type ApiKey = { id: string; name: string; snippet: string; createdAt: string; expiresAt: string | null; lastUsedAt: string | null }
type Expiry = "30" | "90" | "365" | "never"
const expiryLabels: Record<Expiry, string> = { "30": "30 days", "90": "90 days", "365": "1 year", never: "Never expires" }

async function responseError(response: Response, fallback: string) {
  try {
    const body = await response.json()
    return typeof body.error === "string" ? body.error : fallback
  } catch {
    return fallback
  }
}

export function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState("")
  const [expiry, setExpiry] = useState<Expiry>("90")
  const [secret, setSecret] = useState("")
  const [copied, setCopied] = useState(false)
  const [dialogError, setDialogError] = useState("")
  const [pending, setPending] = useState(false)
  const [revokeKey, setRevokeKey] = useState<ApiKey | null>(null)

  const loadKeys = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch("/api/api-keys", { cache: "no-store" })
      if (!response.ok) throw new Error(await responseError(response, "Could not load API keys."))
      const data: { keys: ApiKey[] } = await response.json()
      setKeys(data.keys)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load API keys.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadKeys() }, [loadKeys])

  function changeCreateOpen(open: boolean) {
    if (pending) return
    setCreateOpen(open)
    if (!open) { setName(""); setExpiry("90"); setSecret(""); setCopied(false); setDialogError("") }
  }

  async function createKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setDialogError("")
    try {
      const response = await fetch("/api/api-keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), expiry }) })
      if (!response.ok) throw new Error(await responseError(response, "Could not create the API key."))
      const data: { key: ApiKey; secret: string } = await response.json()
      setKeys((current) => [data.key, ...current])
      setSecret(data.secret)
    } catch (cause) {
      setDialogError(cause instanceof Error ? cause.message : "Could not create the API key.")
    } finally { setPending(false) }
  }

  async function copySecret() {
    try { await navigator.clipboard.writeText(secret); setCopied(true); setDialogError("") }
    catch { setDialogError("Could not copy the key. Select and copy it manually.") }
  }

  async function revoke() {
    if (!revokeKey) return
    setPending(true)
    setDialogError("")
    try {
      const response = await fetch(`/api/api-keys/${encodeURIComponent(revokeKey.id)}`, { method: "DELETE" })
      if (!response.ok) throw new Error(await responseError(response, "Could not revoke the API key."))
      setKeys((current) => current.filter((key) => key.id !== revokeKey.id))
      setRevokeKey(null)
    } catch (cause) {
      setDialogError(cause instanceof Error ? cause.message : "Could not revoke the API key.")
    } finally { setPending(false) }
  }

  return (
    <main className="min-h-dvh bg-background px-5 pb-20 text-foreground">
      <header className="flex items-center justify-between gap-3 pt-9.25 sm:px-2.5">
        <div className="flex min-w-0 items-start gap-2 sm:gap-5.25">
          <Link href="/" aria-label="Back to moderation" className={buttonVariants({ variant: "secondary", size: "icon" })}>
            <span aria-hidden="true" className="relative block size-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/publish/undo-curve.svg" alt="" className="absolute left-[1.75px] top-[5.9px] dark:invert" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/publish/undo-arrow.svg" alt="" className="absolute left-[1.75px] top-[2.9px] dark:invert" />
            </span>
          </Link>
          <div>
            <h1 className="text-xl font-medium">API keys</h1>
            <p className="mt-1 text-sm text-muted-foreground">Create, rotate, and revoke your API keys.</p>
          </div>
        </div>
        <Button type="button" disabled={loading || Boolean(error)} onClick={() => changeCreateOpen(true)}>Create API key</Button>
      </header>

      <section className="mx-auto mt-12.75 w-full max-w-4xl">
        {error ? <div className="mt-8 flex items-center gap-3" role="alert"><p className="text-sm text-destructive">{error}</p><Button variant="outline" size="sm" onClick={() => void loadKeys()}>Try again</Button></div> : null}
        {loading ? <p className="mt-10 text-sm text-muted-foreground" role="status">Loading API keys…</p> : !error && keys.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <span className="flex size-24 items-center justify-center" aria-hidden="true">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/assets/icons/package-open.svg" alt="" className="size-24 dark:invert" /></span>
            <h2 className="mt-3 text-base font-medium">No API keys yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">Create a key to connect a tool to moderation.</p>
          </div>
        ) : !error ? (
          <div className="mt-8 rounded-2xl border border-border">
            <Table>
              <TableHeader><TableRow><TableHead scope="col">Name</TableHead><TableHead scope="col">Key</TableHead><TableHead scope="col">Last used</TableHead><TableHead scope="col"><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
              <TableBody>{keys.map((key) => <TableRow key={key.id}>
                <TableCell className="font-medium">{key.name}</TableCell>
                <TableCell className="font-mono text-muted-foreground">{key.snippet}</TableCell>
                <TableCell className="text-muted-foreground">{key.lastUsedAt ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(key.lastUsedAt)) : "Never"}</TableCell>
                <TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Actions for ${key.name}`} />}><HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} /></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem variant="destructive" onClick={() => { setDialogError(""); setRevokeKey(key) }}>Revoke key</DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell>
              </TableRow>)}</TableBody>
            </Table>
          </div>
        ) : null}
      </section>

      <Dialog open={createOpen} onOpenChange={changeCreateOpen}>
        <DialogContent showCloseButton={!pending}>
          {secret ? <>
            <DialogHeader><DialogTitle>Your API key</DialogTitle><DialogDescription>Copy this key now and store it somewhere safe. You won’t be able to see it again.</DialogDescription></DialogHeader>
            <div className="space-y-2"><Label htmlFor="created-key">API key</Label><Input id="created-key" readOnly value={secret} onFocus={(event) => event.currentTarget.select()} className="font-mono" /></div>
            {dialogError && <p role="alert" className="text-sm text-destructive">{dialogError}</p>}
            <DialogFooter><Button variant="outline" type="button" onClick={() => changeCreateOpen(false)}>Done</Button><Button type="button" onClick={() => void copySecret()}>{copied ? "Copied" : "Copy key"}</Button></DialogFooter>
          </> : <form className="grid gap-6" onSubmit={(event) => void createKey(event)}>
            <DialogHeader><DialogTitle>Create API key</DialogTitle><DialogDescription>Name this key and choose when it expires.</DialogDescription></DialogHeader>
            <div className="space-y-2"><Label htmlFor="key-name">Name</Label><Input id="key-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Moderation assistant" required maxLength={100} disabled={pending} /></div>
            <div className="space-y-2"><Label htmlFor="key-expiry">Expiration</Label><Select value={expiry} onValueChange={(value) => { if (value && value in expiryLabels) setExpiry(value as Expiry) }}><SelectTrigger id="key-expiry" className="w-full" disabled={pending}><SelectValue>{expiryLabels[expiry]}</SelectValue></SelectTrigger><SelectContent>{Object.entries(expiryLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div>
            {dialogError && <p role="alert" className="text-sm text-destructive">{dialogError}</p>}
            <DialogFooter><Button variant="outline" type="button" disabled={pending} onClick={() => changeCreateOpen(false)}>Cancel</Button><Button type="submit" disabled={pending || !name.trim()}>{pending ? "Creating…" : "Create key"}</Button></DialogFooter>
          </form>}
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(revokeKey)} onOpenChange={(open) => { if (!open && !pending) { setRevokeKey(null); setDialogError("") } }}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Revoke API key?</AlertDialogTitle><AlertDialogDescription>The key “{revokeKey?.name}” will stop working immediately. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
          {dialogError && <p role="alert" className="text-sm text-destructive">{dialogError}</p>}
          <AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel><AlertDialogAction variant="destructive" disabled={pending} onClick={() => void revoke()}>{pending ? "Revoking…" : "Revoke key"}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
