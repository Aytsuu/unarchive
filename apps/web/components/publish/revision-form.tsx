"use client"

import Link from "next/link"
import { useRef, useState, type FormEvent } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { TopicsSelect } from "@/components/publish/topics-select"
import { ProjectCredits } from "@/components/publish/project-credits"
import { RepeatableFields, type RepeatableField } from "@/components/publish/repeatable-fields"
import type { ReferenceProject } from "@/components/publish/reference-projects"
import { useInstitutionIndex } from "@/components/institutions/institution-catalog"
import { campusSelectionError, institutionPayload, type InstitutionValue } from "@/lib/institutions/catalog"

export type RevisionInitial = {
  id: string; title: string; abstract: string; institution: InstitutionValue; staleCampus?: boolean
  dateStarted: string; dateEnded: string; topics: string[]; links: string[]; contributors: string[]
  references: ReferenceProject[]; unavailableIds: string[]; demoCount: number; reason: string; resubmitted: boolean
}

export function RevisionForm({ initial }: { initial: RevisionInitial }) {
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
  const [references, setReferences] = useState(initial.references)
  const [retained, setRetained] = useState(Array.from({ length: initial.demoCount }, (_, index) => index))
  const [files, setFiles] = useState<File[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(initial.resubmitted)
  const [error, setError] = useState("")
  const nextId = useRef(Math.max(links.length, contributors.length))
  const inFlight = useRef(false)
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null)
  const unavailable = references.some((ref) => initial.unavailableIds.includes(ref.id))
  const resubmitNeeds = [
    !title.trim() ? "enter a title" : "",
    unavailable ? "remove unavailable reference projects" : "",
    campusError ? "choose or enter a campus" : "",
    !confirmed ? "confirm the publishing statements" : "",
  ].filter(Boolean)
  const resubmitHint = pending || resubmitNeeds.length === 0 ? "" : `To resubmit, ${resubmitNeeds.length === 1 ? resubmitNeeds[0] : `${resubmitNeeds.slice(0, -1).join(", ")} and ${resubmitNeeds[resubmitNeeds.length - 1]}`}.`

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current || done || !confirmed || unavailable) return
    if (campusError) { setError(campusError); return }
    if (retained.length + files.length > 5) { setError("Choose up to five demo images."); return }
    const project = {
      projectType: "thesis", title, abstract, ...institutionPayload(institution), dateStarted, dateEnded, topics,
      links: links.map((field) => field.value.trim()).filter(Boolean),
      contributors: contributors.map((field) => field.value.trim()).filter(Boolean),
      referenceProjectIds: references.map((ref) => ref.id),
      consents: { permission: true, contributorsPermission: true, detailsAccurate: true, universityIp: true },
    }
    const fingerprint = JSON.stringify([project, retained, files.map((file) => [file.name, file.size, file.lastModified, file.type])])
    if (!globalThis.crypto?.randomUUID) { setError("A secure connection is required to submit."); return }
    if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, key: crypto.randomUUID() }
    const form = new FormData()
    form.set("project", JSON.stringify(project))
    form.set("retained", JSON.stringify(retained))
    for (const file of files) form.append("demos", file)
    inFlight.current = true
    setPending(true)
    setError("")
    try {
      const response = await fetch(`/api/submissions/${initial.id}/resubmit`, { method: "POST", headers: { "Idempotency-Key": attempt.current.key }, body: form })
      const result: unknown = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result && typeof result === "object" && "error" in result && typeof result.error === "string" ? result.error : "Unable to resubmit. Please try again.")
      setDone(true)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to resubmit. Please try again.") }
    finally { inFlight.current = false; setPending(false) }
  }

  return <main className="min-h-dvh bg-background px-5 pb-20 text-foreground">
    <header className="flex items-center justify-between gap-3 pt-9.25 sm:px-2.5">
      <div className="flex min-w-0 items-center gap-2 sm:gap-5.25">
        <Link href="/home" aria-label="Back to home" aria-disabled={pending} onClick={(event) => { if (pending) event.preventDefault() }} className={buttonVariants({ variant: "secondary", size: "icon", className: pending ? "pointer-events-none opacity-50" : "" })}>
          <span aria-hidden="true" className="relative block size-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/publish/undo-curve.svg" alt="" className="absolute left-[1.75px] top-[5.9px] dark:invert" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/publish/undo-arrow.svg" alt="" className="absolute left-[1.75px] top-[2.9px] dark:invert" />
          </span>
        </Link>
        <span className="text-xl font-medium">Revise</span>
      </div>
      {!done && <Button type="submit" form="revision-form" disabled={pending || !confirmed || unavailable || !title.trim()} aria-describedby={resubmitHint ? "resubmit-hint" : undefined}>{pending ? "Submitting..." : "Resubmit for review"}</Button>}
    </header>

    <div className="mx-auto mt-12.75 w-full max-w-md">
      <h1 className="text-center text-[26px] font-medium leading-7.75">Revise your submission</h1>
      <p className="mt-2 text-center text-sm leading-5 text-muted-foreground">Review the feedback and update your project before resubmitting.</p>
      <section className="mt-8 rounded-xl border p-5" aria-labelledby="revision-reason">
        <h2 id="revision-reason" className="text-sm font-medium">Moderator feedback</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-5">{initial.reason}</p>
      </section>
      {done ? <p className="mt-6 text-sm" role="status">Your revision has been submitted for review.</p> : <form id="revision-form" onSubmit={submit} aria-busy={pending} className="mt-8 space-y-6">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {resubmitHint && <p id="resubmit-hint" className="text-sm text-muted-foreground">{resubmitHint}</p>}
      <fieldset disabled={pending} className="min-w-0 space-y-6">
        <div className="space-y-2"><Label htmlFor="revision-title">Project Title</Label><Input id="revision-title" variant="soft" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="revision-abstract">Abstract</Label><Textarea id="revision-abstract" maxLength={10000} value={abstract} onChange={(e) => setAbstract(e.target.value)} className="h-44" /></div>
        <div className="space-y-2"><h2 className="text-sm font-medium">Topics</h2><TopicsSelect value={topics} onChange={setTopics} variant="soft" /></div>
        <div className="space-y-2"><h2 className="text-sm font-medium">Links</h2><RepeatableFields kind="link" fields={links} onChange={setLinks} onAdd={() => setLinks((current) => [...current, { id: nextId.current++, value: "" }])} variant="soft" /></div>
        <ProjectCredits variant="soft" institution={institution} onInstitutionChange={setInstitution} campusError={campusError ?? undefined} staleCampus={initial.staleCampus && institution.campusCustom && institution.campus === initial.institution.campus} dateEnded={dateEnded} minDateEnded={dateStarted} onDateEndedChange={setDateEnded} contributors={contributors} onAddContributor={() => setContributors((current) => [...current, { id: nextId.current++, value: "" }])} onContributorsChange={setContributors} referenceProjects={references} onReferenceProjectsChange={setReferences} />
        {unavailable && <p role="alert" className="text-sm text-destructive">Remove unavailable reference projects before resubmitting.</p>}
        <section className="space-y-3"><h2 className="text-sm font-medium">Demo images</h2>
          {retained.map((index) => <div key={index} className="flex items-center gap-3"><img src={`/api/submissions/${initial.id}/demos/${index}`} alt={`Submitted demo ${index + 1}`} className="size-20 rounded object-cover" /><Button type="button" variant="outline" onClick={() => setRetained((current) => current.filter((value) => value !== index))}>Remove image {index + 1}</Button></div>)}
          <Label htmlFor="revision-demos">Add PNG or JPEG images (maximum five total)</Label><Input id="revision-demos" variant="soft" type="file" accept="image/png,image/jpeg" multiple onChange={(e) => { setFiles(Array.from(e.target.files ?? [])); attempt.current = null }} />
        </section>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} required />I confirm I have permission to publish, have contributor permission, the details are accurate, and the project respects university intellectual property.</label>
      </fieldset>
    </form>}
    </div>
  </main>
}
