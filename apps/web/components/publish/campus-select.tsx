"use client"

import { useEffect, useRef } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CAMPUS_NAME_MAX, CUSTOM_CAMPUS, findCampusByName, recordedCampuses, type Institution, type InstitutionValue } from "@/lib/institutions/catalog"

/**
 * Shown only for institutions with recorded campuses. "Not in the options" opens a required text
 * field for a campus the directory does not list yet.
 */
export function CampusSelect({ institution, value, onChange, error, staleCampus, variant = "default" }: { institution: Institution; value: InstitutionValue; onChange: (value: InstitutionValue) => void; error?: string; staleCampus?: boolean; variant?: "default" | "soft" }) {
  const campuses = recordedCampuses(institution)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const selected = typeof value.campusId === "string" && value.campusId ? value.campusId : value.campusCustom ? CUSTOM_CAMPUS : ""
  const selectedLabel = selected === CUSTOM_CAMPUS ? "Not in the options" : campuses.find((campus) => campus.id === selected)?.name ?? (selected ? value.campus : undefined)
  const listed = value.campusCustom ? findCampusByName(institution, value.campus ?? "") : undefined
  const base = { institution: value.institution, institutionId: value.institutionId }

  function pick(next: string) {
    if (next === CUSTOM_CAMPUS) onChange({ ...base, campusId: null, campus: value.campusCustom ? value.campus ?? "" : "", campusCustom: true })
    else if (next) onChange({ ...base, campusId: next, campus: campuses.find((campus) => campus.id === next)?.name ?? "" })
    else onChange(base)
  }

  useEffect(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    function autofill(event: Event) {
      const candidate = (event as CustomEvent<unknown>).detail
      if (typeof candidate !== "string") return
      const campus = recordedCampuses(institution).find((item) => item.id === candidate) ?? findCampusByName(institution, candidate)
      if (campus) onChange({ institution: value.institution, institutionId: value.institutionId, campusId: campus.id, campus: campus.name })
      else onChange({ institution: value.institution, institutionId: value.institutionId, campusId: null, campus: value.campusCustom ? value.campus ?? "" : "", campusCustom: true })
    }
    trigger.addEventListener("dev-autofill-campus", autofill)
    return () => trigger.removeEventListener("dev-autofill-campus", autofill)
  }, [institution, value, onChange])

  if (!campuses.length) return null

  return <div className="space-y-2" data-dev-campus>
    <Label htmlFor="campus">Campus</Label>
    <Select value={selected || null} onValueChange={(next) => { if (next !== null) pick(next) }}>
      <SelectTrigger ref={triggerRef} id="campus" data-dev-campus-control aria-label="Campus" aria-invalid={Boolean(error) && !value.campusCustom} aria-describedby={error && !value.campusCustom ? "campus-hint campus-error" : "campus-hint"} className={`w-full${variant === "soft" ? " rounded-xl" : ""}`}>
        <SelectValue placeholder="Choose a campus">{selectedLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent className="[&_[data-slot=select-item]>span:first-child]:min-w-0 [&_[data-slot=select-item]>span:first-child]:shrink [&_[data-slot=select-item]>span:first-child]:whitespace-normal [&_[data-slot=select-item]>span:first-child]:break-words">
        {campuses.map((campus) => <SelectItem key={campus.id} value={campus.id}>{campus.name}</SelectItem>)}
        <SelectItem value={CUSTOM_CAMPUS}>Not in the options</SelectItem>
      </SelectContent>
    </Select>
    <p id="campus-hint" className="text-xs text-muted-foreground">{staleCampus ? "This campus is no longer in the directory. Keep it or choose another." : "Campuses come from the CHED directory, which may not be up to date."}</p>
    {value.campusCustom && <div className="space-y-2">
      <Label htmlFor="campus-name">Campus name</Label>
      <Input id="campus-name" variant={variant} required maxLength={CAMPUS_NAME_MAX} autoComplete="off" placeholder="Enter the campus name" value={value.campus ?? ""} aria-invalid={Boolean(error)} aria-describedby={error ? "campus-error" : undefined}
        onChange={(event) => onChange({ ...base, campusId: null, campus: event.target.value, campusCustom: true })}
        onBlur={() => { if (listed) onChange({ ...base, campusId: listed.id, campus: listed.name }) }} />
      {listed && <p className="text-xs text-muted-foreground">{listed.name} is in the list; it will be selected.</p>}
    </div>}
    {error && <p id="campus-error" role="alert" className="text-xs text-destructive">{error}</p>}
  </div>
}
