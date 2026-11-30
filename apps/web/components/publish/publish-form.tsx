"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type ChangeEvent, type ComponentType, type DragEvent } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"
import { ProjectCredits } from "@/components/publish/project-credits"
import { PublishConsents } from "@/components/publish/publish-consents"
import { RepeatableFields, type RepeatableField } from "@/components/publish/repeatable-fields"
import { DemoUploader } from "@/components/publish/demo-uploader"
import { TopicsSelect } from "@/components/publish/topics-select"
import type { ReferenceProject } from "@/components/publish/reference-projects"
import { useInstitutionIndex } from "@/components/institutions/institution-catalog"
import { matchInstitution } from "@/lib/institutions/match"
import { campusSelectionError, emptyInstitutionValue, institutionPayload, type InstitutionValue } from "@/lib/institutions/catalog"
import { ManuscriptPrompt } from "@/components/publish/manuscript-prompt"
import { SuggestionPopover } from "@/components/publish/suggestion-popover"
import type { ManuscriptCandidate, ManuscriptCandidates, ManuscriptField } from "@/lib/manuscript/parser"

type ManuscriptReviewComponent = ComponentType<{ uploadVisible?: boolean; initialFile?: File | null; onApply: (field: ManuscriptField, value: string, candidate: ManuscriptCandidate) => boolean | void; onSourcesReset?: () => void; onResults: (results: ManuscriptCandidates) => void; viewRequest?: { candidate: ManuscriptCandidate; sequence: number } }>

export function PublishForm() {
  const [step, setStep] = useState(1)
  const [title, setTitle] = useState("")
  const [abstract, setAbstract] = useState("")
  const [topics, setTopics] = useState<string[]>([])
  const nextFieldId = useRef(0)
  const [links, setLinks] = useState<RepeatableField[]>([])
  const [photos, setPhotos] = useState<File[]>([])
  const [institution, setInstitution] = useState<InstitutionValue>(emptyInstitutionValue)
  const [showCampusError, setShowCampusError] = useState(false)
  const { data: institutions, index: institutionIndex, isError: institutionDirectoryError, refetch: retryInstitutions } = useInstitutionIndex()
  const campusError = campusSelectionError(institution, institution.institutionId ? institutionIndex.get(institution.institutionId) : undefined)
  // Clear the campus message at the top once the campus changes; the field shows the live error.
  const changeInstitution = (value: InstitutionValue) => { setInstitution(value); setStatus((current) => current && current === campusError ? "" : current) }
  const [dateEnded, setDateEnded] = useState("")
  const [contributors, setContributors] = useState<RepeatableField[]>([])
  const [referenceProjects, setReferenceProjects] = useState<ReferenceProject[]>([])
  const [publishRights, setPublishRights] = useState(false)
  const [contributorAccuracy, setContributorAccuracy] = useState(false)
  const [status, setStatus] = useState("")
  const [manuscriptSession, setManuscriptSession] = useState(0)
  const [pendingManuscript, setPendingManuscript] = useState<File | null>(null)
  const [ManuscriptReview, setManuscriptReview] = useState<ManuscriptReviewComponent | null>(null)
  const [manuscriptResults, setManuscriptResults] = useState<ManuscriptCandidates>({ title: [], abstract: [], institution: [], authors: [], year: [] })
  const [viewRequest, setViewRequest] = useState<{ candidate: ManuscriptCandidate; sequence: number }>()
  const [pending, setPending] = useState(false)
  const pendingRef = useRef(false)
  const submissionId = useRef<string | null>(null)
  const missingRequired = (step === 1 && !title.trim()) || (step === 3 && (!publishRights || !contributorAccuracy))

  useEffect(() => {
    let active = true
    void import("@/components/publish/manuscript-review").then((module) => {
      if (active) setManuscriptReview(() => module.ManuscriptReview)
    })
    return () => { active = false }
  }, [])

  function clearProject() {
    setStep(1)
    setTitle("")
    setAbstract("")
    setTopics([])
    setLinks([])
    setPhotos([])
    setInstitution(emptyInstitutionValue)
    setShowCampusError(false)
    setDateEnded("")
    setContributors([])
    setReferenceProjects([])
    setPublishRights(false)
    setContributorAccuracy(false)
    setStatus("")
    setPendingManuscript(null)
    setManuscriptSession((current) => current + 1)
    setManuscriptResults({ title: [], abstract: [], institution: [], authors: [], year: [] })
    setViewRequest(undefined)
    submissionId.current = null
  }

  function addContributor() {
    const id = nextFieldId.current++
    setContributors((current) => [...current, { id, value: "" }])
  }

  function applyManuscriptField(field: ManuscriptField, value: string) {
    if (field === "title") setTitle(value)
    if (field === "abstract") setAbstract(value)
    if (field === "institution") {
      if (!institutions) {
        if (institutionDirectoryError) void retryInstitutions()
        return false
      }
      setInstitution(matchInstitution(value, institutions) ?? { institution: value.trim().slice(0, 200) })
    }
    if (field === "year") {
      if (!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value)) return false
      setDateEnded(value)
    }
    if (field === "authors") {
      const names = value.split(/\n/).map((name) => name.trim()).filter(Boolean)
      if (contributors.some(({ value: current }) => current.trim()) && !window.confirm("Replace the authors and contributors already entered with these names?")) return false
      setContributors(names.map((name) => ({ id: nextFieldId.current++, value: name })))
    }
    return true
  }

  function renderSuggestion(field: ManuscriptField) {
    return <SuggestionPopover field={field} candidates={manuscriptResults[field]} onApply={(candidate) => applyManuscriptField(field, field === "year" ? candidate.monthYear ?? "" : candidate.value)} onView={(candidate) => setViewRequest((current) => ({ candidate, sequence: (current?.sequence ?? 0) + 1 }))} />
  }

  function validateDetails() {
    if (!title.trim()) return "Enter a project title."
    if (title.trim().length > 200) return "The project title must be at most 200 characters."
    if (abstract.trim().length > 10000) return "The abstract must be at most 10,000 characters."
    const values = links.map(({ value }) => value.trim()).filter(Boolean)
    if (values.length > 20) return "Add no more than 20 links."
    if (values.some((value) => value.length > 2048)) return "Each link must be at most 2,048 characters."
    if (values.some((value) => {
      try {
        const url = new URL(value)
        return !["http:", "https:"].includes(url.protocol) || Boolean(url.username || url.password)
      } catch { return true }
    })) return "Enter valid HTTP or HTTPS links without credentials."
    return ""
  }

  function validateCredits() {
    if (institution.institution.trim().length > 200) return "The institution must be at most 200 characters."
    if (campusError) { setShowCampusError(true); return campusError }
    if (dateEnded && !/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(dateEnded)) return "Enter a valid completion month and year."
    const names = contributors.map(({ value }) => value.trim()).filter(Boolean)
    if (names.length > 50) return "Add no more than 50 contributors."
    if (names.some((name) => name.length > 200)) return "Each contributor's name must be at most 200 characters."
    return ""
  }

  async function nextStep() {
    if (pendingRef.current || missingRequired) return
    setStatus("")
    if (step === 1) {
      const error = validateDetails()
      if (error) return setStatus(error)
      return setStep(2)
    }
    if (step === 2) {
      const error = validateCredits()
      if (error) return setStatus(error)
      return setStep(3)
    }
    const detailsError = validateDetails()
    if (detailsError) { setStep(1); return setStatus(detailsError) }
    const creditsError = validateCredits()
    if (creditsError) { setStep(2); return setStatus(creditsError) }

    const body = new FormData()
    body.set("project", JSON.stringify({
      projectType: "thesis",
      title: title.trim(),
      abstract: abstract.trim(),
      topics,
      links: links.map(({ value }) => value.trim()).filter(Boolean),
      ...institutionPayload(institution),
      dateEnded,
      contributors: contributors.map(({ value }) => value.trim()).filter(Boolean),
      referenceProjectIds: referenceProjects.map((project) => project.id),
      consents: { permission: true, contributorsPermission: true, detailsAccurate: true, universityIp: true },
    }))
    for (const photo of photos) body.append("demos", photo)
    pendingRef.current = true
    setPending(true)
    let response: Response
    try {
      submissionId.current ??= crypto.randomUUID()
      response = await fetch("/api/projects", { method: "POST", body, headers: { "Idempotency-Key": submissionId.current } })
    } catch {
      setStatus("Unable to publish your project. Please check your connection and try again.")
      pendingRef.current = false
      setPending(false)
      return
    }
    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null)
      const message = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string" ? payload.error : "Unable to publish your project. Please try again."
      setStatus(response.status === 401 ? "Your session has expired. Please sign in and try again." : message)
      if (response.status === 409) submissionId.current = null
      pendingRef.current = false
      setPending(false)
      return
    }
    clearProject()
    pendingRef.current = false
    setPending(false)
  }

  function addLink() {
    const id = nextFieldId.current++
    setLinks((current) => [...current, { id, value: "" }])
  }

  function addPhotos(files: FileList | File[]) {
    const selected = Array.from(files)
    if (selected.some((file) => !["image/png", "image/jpeg"].includes(file.type))) return setStatus("Only PNG and JPEG images are supported.")
    if (selected.some((file) => file.size > 5 * 1024 * 1024)) return setStatus("Each image must be no larger than 5 MB.")
    if (photos.length + selected.length > 5) return setStatus("Add no more than 5 demo images.")
    setPhotos((current) => [...current, ...selected])
    setStatus("")
  }

  function onPhotosChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addPhotos(event.target.files)
    event.target.value = ""
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    addPhotos(event.dataTransfer.files)
  }

  return (
    <main className="min-h-dvh bg-background px-5 pb-20 text-foreground">
      <header className="flex items-center justify-between gap-3 pt-9.25 sm:px-2.5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-5.25">
        <Link href="/home" aria-label="Back to home" aria-disabled={pending} onClick={(event) => { if (pending) event.preventDefault() }} className={buttonVariants({ variant: "secondary", size: "icon", className: pending ? "pointer-events-none opacity-50" : "" })}>
          <span aria-hidden="true" className="relative block size-5">
            {/* Figma's undo icon has two separate vector layers. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/publish/undo-curve.svg" alt="" className="absolute left-[1.75px] top-[5.9px] dark:invert" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/publish/undo-arrow.svg" alt="" className="absolute left-[1.75px] top-[2.9px] dark:invert" />
          </span>
        </Link>
        <span className="text-xl font-medium">Publish</span>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" className="sm:w-29.75" onClick={() => { setStatus(""); setStep((current) => Math.max(1, current - 1)) }} disabled={step === 1 || pending}>Previous</Button>
          <Button type="button" className="sm:w-29.75" onClick={nextStep} disabled={pending || missingRequired}>
            {pending ? "Publishing..." : step < 3 ? "Next" : "Publish"}
          </Button>
        </div>
      </header>

      {ManuscriptReview ? <ManuscriptReview key={manuscriptSession} uploadVisible={step === 1} initialFile={pendingManuscript} onApply={applyManuscriptField} viewRequest={viewRequest} onResults={setManuscriptResults} onSourcesReset={() => { setPendingManuscript(null); setManuscriptResults({ title: [], abstract: [], institution: [], authors: [], year: [] }); setViewRequest(undefined) }} /> : <ManuscriptPrompt visible={step === 1} fileName={pendingManuscript?.name} onFile={setPendingManuscript} />}

      <section className="mx-auto mt-12.75 flex w-full max-w-112 flex-col items-center" aria-busy={pending}>
        <Progress value={step * 100 / 3} aria-label="Publish progress" aria-valuetext={`Step ${step} of 3`} className="mx-auto w-55 max-w-full **:data-[slot=progress-track]:h-2" />
        <p className="sr-only" aria-live="polite">Step {step} of 3</p>
        <h1 className="mt-8.5 text-center text-[26px] font-medium leading-7.75">Share your work</h1>
        <p className="mt-2 max-w-sm text-center text-sm leading-5 text-muted-foreground">Make your research or project discoverable to others.</p>
        {status && <p role="alert" className="mt-4 text-center text-sm text-destructive">{status}</p>}

        {step === 1 ? (
          <div className="mt-12.5 w-full">
            <div className="space-y-2">
              <div className="flex items-center gap-2"><Label htmlFor="publish-title">Project Title</Label>{renderSuggestion("title")}</div>
              <Input id="publish-title" variant="soft" placeholder="Add title" required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)}/>
            </div>
            <div className="mt-6.5 space-y-2">
              <div className="flex items-center gap-2"><Label htmlFor="publish-abstract">Abstract</Label>{renderSuggestion("abstract")}</div>
              <Textarea id="publish-abstract" placeholder="Add abstract" maxLength={10000} value={abstract} onChange={(event) => setAbstract(event.target.value)} className="h-44" />
            </div>
            <div className="mt-8.5 space-y-2 px-1.25">
              <h2 className="text-sm font-medium">Topics</h2>
              <TopicsSelect value={topics} onChange={setTopics} variant="soft" />
            </div>
            <div className="mt-8.5 space-y-2 px-1.25">
              <h2 className="text-sm font-medium">Links</h2>
              <p className="text-sm text-muted-foreground">Add relevant links of this project</p>
              <RepeatableFields kind="link" fields={links} onAdd={addLink} onChange={setLinks} variant="soft" />
            </div>
            <div className="mt-8.5 space-y-2 px-1.25">
              <h2 className="text-sm font-medium">Demos</h2>
              <p className="text-sm text-muted-foreground">Add relevant demo images of this project</p>
              <DemoUploader photos={photos} onPhotosChange={onPhotosChange} onDrop={onDrop} onRemove={(index) => setPhotos((current) => current.filter((_, i) => i !== index))} />
            </div>
          </div>
        ) : step === 2 ? (
          <ProjectCredits variant="soft" institution={institution} onInstitutionChange={changeInstitution} campusError={showCampusError ? campusError ?? undefined : undefined} dateEnded={dateEnded} onDateEndedChange={setDateEnded} contributors={contributors} onAddContributor={addContributor} onContributorsChange={setContributors} referenceProjects={referenceProjects} onReferenceProjectsChange={setReferenceProjects} renderSuggestion={renderSuggestion} />
        ) : (
          <PublishConsents publishRights={publishRights} contributorAccuracy={contributorAccuracy} onPublishRightsChange={setPublishRights} onContributorAccuracyChange={setContributorAccuracy} disabled={pending} />
        )}
      </section>
    </main>
  )
}
