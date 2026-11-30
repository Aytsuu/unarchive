"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useRef, useState, type FormEvent } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ProjectCredits } from "@/components/publish/project-credits"
import { RepeatableFields, type RepeatableField } from "@/components/publish/repeatable-fields"
import { TopicsSelect } from "@/components/publish/topics-select"
import type { ReferenceProject } from "@/components/publish/reference-projects"
import { prepareProjectEdit } from "@/lib/projects/edit-draft"
import { ProjectWithdraw } from "@/components/projects/project-withdraw"
import { invalidateProjectListings } from "@/components/projects/listing-cache"
import { useInstitutionIndex } from "@/components/institutions/institution-catalog"
import { campusSelectionError, type InstitutionValue } from "@/lib/institutions/catalog"

export type ProjectEditInitial = {
  id: string; currentVersion: number; title: string; abstract: string;
  institution: InstitutionValue; staleCampus?: boolean; dateStarted: string; dateEnded: string; projectType: string;
  topics: string[]; links: string[]; contributors: string[]; references: ReferenceProject[];
  unavailableReferenceIds: string[]
}

export function ProjectEditForm({ initial }: { initial: ProjectEditInitial }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [title, setTitle] = useState(initial.title)
  const [abstract, setAbstract] = useState(initial.abstract)
  const [institution, setInstitution] = useState(initial.institution)
  const { index: institutionIndex } = useInstitutionIndex()
  const campusError = campusSelectionError(institution, institution.institutionId ? institutionIndex.get(institution.institutionId) : undefined)
  const dateStarted = initial.dateStarted
  const [dateEnded, setDateEnded] = useState(initial.dateEnded)
  const [topics, setTopics] = useState(initial.topics)
  const [links, setLinks] = useState<RepeatableField[]>(initial.links.map((value, id) => ({ id, value })))
  const [contributors, setContributors] = useState<RepeatableField[]>(initial.contributors.map((value, id) => ({ id, value })))
  const [references, setReferences] = useState<ReferenceProject[]>(initial.references)
  const [typeConfirmed, setTypeConfirmed] = useState(initial.projectType === "thesis")
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState("")
  const pendingRef = useRef(false)
  const submission = useRef<{ fingerprint: string; key: string } | null>(null)
  const nextId = useRef(Math.max(initial.links.length, initial.contributors.length))
  const unavailable = references.filter((item) => initial.unavailableReferenceIds.includes(item.id))

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendingRef.current || saved || !typeConfirmed || !title.trim() || unavailable.length) return
    if (campusError) { setError(campusError); return }
    const project = prepareProjectEdit({ title, abstract, institution, dateStarted, dateEnded, topics, links, contributors, references })
    const body = { expectedVersion: initial.currentVersion, project }
    const fingerprint = JSON.stringify(body)
    if (!globalThis.crypto?.randomUUID) { setError("A secure connection is required to save changes."); return }
    if (submission.current?.fingerprint !== fingerprint) submission.current = { fingerprint, key: crypto.randomUUID() }
    setError("")
    pendingRef.current = true
    setPending(true)
    try {
      const response = await fetch(`/api/projects/${initial.id}`, { method: "PUT", headers: { "Content-Type": "application/json", "Idempotency-Key": submission.current.key }, body: fingerprint })
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null)
        if (response.status === 409) throw new Error("This project changed since you opened it. Your edits have not been saved; reload the latest version before trying again.")
        const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string" ? payload.error : "Unable to save changes. Please try again."
        throw new Error(message)
      }
      setSaved(true)
      await response.json().catch(() => null)
      await invalidateProjectListings(queryClient)
      // Drop every cached version of this project so the page shows the new version, not the cached one.
      queryClient.removeQueries({ queryKey: ["project", initial.id.toLowerCase()] })
      router.replace(`/projects/${initial.id}`)
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save changes. Please try again.")
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  return <main className="min-h-dvh bg-background px-5 pb-20 text-foreground">
    <header className="flex items-center justify-between gap-2 pt-9.25 sm:gap-3 sm:px-2.5">
      <div className="flex min-w-0 items-center gap-2 sm:gap-5.25">
        <Link href={`/projects/${initial.id}`} aria-label="Back to project" aria-disabled={pending || saved} onClick={(event) => { if (pending || saved) event.preventDefault() }} className={buttonVariants({ variant: "secondary", size: "icon", className: pending || saved ? "pointer-events-none opacity-50" : "" })}>
          <span aria-hidden="true" className="relative block size-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/publish/undo-curve.svg" alt="" className="absolute left-[1.75px] top-[5.9px] dark:invert" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/publish/undo-arrow.svg" alt="" className="absolute left-[1.75px] top-[2.9px] dark:invert" />
          </span>
        </Link>
        <span className="text-base font-medium sm:text-xl">Edit project</span>
      </div>
      <div className="ml-auto flex shrink-0 justify-end gap-1 sm:gap-2">
        <ProjectWithdraw projectId={initial.id} disabled={pending || saved} />
        <Button type="submit" form="project-edit-form" className="max-sm:px-2" aria-label={pending ? "Saving..." : "Save new version"} disabled={pending || saved || !title.trim() || !typeConfirmed || unavailable.length > 0}>{pending ? "Saving..." : <><span className="sm:hidden">Save</span><span className="hidden sm:inline">Save new version</span></>}</Button>
      </div>
    </header>
    <form id="project-edit-form" onSubmit={save} className="mx-auto mt-12.75 w-full max-w-md">
      <h1 className="text-center text-[26px] font-medium leading-7.75">Update your project</h1>
      <p className="mx-auto mt-2 max-w-sm text-center text-sm leading-5 text-muted-foreground">Saving creates a new version. Earlier versions and their demos remain available.</p>
      {error && <div role="alert" className="mt-4 text-sm text-destructive"><p>{error}</p>{error.startsWith("This project changed") && <a href={`/projects/${initial.id}/edit`} className="underline underline-offset-4">Reload the latest version</a>}</div>}
      {saved && <p role="status" className="mt-4 text-sm text-muted-foreground">Project saved. Opening the new version...</p>}
      <fieldset disabled={pending || saved} className="mt-12.5 space-y-6">
        {!typeConfirmed && <div className="flex items-start gap-3"><Checkbox id="confirm-thesis-type" checked={typeConfirmed} onCheckedChange={setTypeConfirmed} /><Label htmlFor="confirm-thesis-type" className="leading-5">I confirm this project is a thesis.</Label></div>}
        <div className="space-y-2"><Label htmlFor="edit-title">Project Title</Label><Input id="edit-title" variant="soft" required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="edit-abstract">Abstract</Label><Textarea id="edit-abstract" maxLength={10000} value={abstract} onChange={(event) => setAbstract(event.target.value)} className="h-44" /></div>
        <div className="space-y-2"><h2 className="text-sm font-medium">Topics</h2><TopicsSelect value={topics} onChange={setTopics} variant="soft" /></div>
        <div className="space-y-2"><h2 className="text-sm font-medium">Links</h2><p className="text-sm text-muted-foreground">Add relevant links of this project</p><RepeatableFields kind="link" fields={links} onChange={setLinks} onAdd={() => setLinks((current) => [...current, { id: nextId.current++, value: "" }])} variant="soft" /></div>
        <ProjectCredits variant="soft" institution={institution} onInstitutionChange={setInstitution} campusError={campusError ?? undefined} staleCampus={initial.staleCampus && institution.campusCustom && institution.campus === initial.institution.campus} dateEnded={dateEnded} minDateEnded={dateStarted} onDateEndedChange={setDateEnded} contributors={contributors} onAddContributor={() => setContributors((current) => [...current, { id: nextId.current++, value: "" }])} onContributorsChange={setContributors} referenceProjects={references} onReferenceProjectsChange={setReferences} />
        {unavailable.length > 0 && <p role="alert" className="text-sm text-destructive">Some referenced projects are unavailable. Remove the unavailable references before saving.</p>}
      </fieldset>
    </form>
  </main>
}
