"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox"
import { normalizeInstitution, useInstitutions } from "@/components/institutions/institution-catalog"
import { institutionRegions, type Institution, type InstitutionValue } from "@/lib/institutions/catalog"

const CUSTOM_PREFIX = "custom:"
const MATCH_LIMIT = 40

function valueKey(value: InstitutionValue) {
  if (value.institutionId) return value.institutionId
  const custom = value.institution.trim()
  return custom ? `${CUSTOM_PREFIX}${custom}` : null
}

/** Directory pick (by id), or a free-text name when the institution is not listed. */
export function institutionFromDirectory(name: string, list: readonly Institution[]): InstitutionValue {
  const key = normalizeInstitution(name)
  const matches = list.filter((item) => normalizeInstitution(item.name) === key)
  return matches.length === 1 ? { institution: matches[0].name, institutionId: matches[0].id } : { institution: name.trim().slice(0, 200) }
}

export function InstitutionSelect({ value, onChange, variant = "default" }: { value: InstitutionValue; onChange: (value: InstitutionValue) => void; variant?: "default" | "soft" }) {
  const [input, setInput] = useState(value.institution)
  const [previousValue, setPreviousValue] = useState(value.institution)
  if (value.institution !== previousValue) {
    setPreviousValue(value.institution)
    setInput(value.institution)
  }
  const anchor = useRef<HTMLDivElement>(null)
  const { data = [], isError, isPending, refetch } = useInstitutions()
  const byId = useMemo(() => new Map(data.map((item) => [item.id, item])), [data])
  const sharedNames = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of data) counts.set(normalizeInstitution(item.name), (counts.get(normalizeInstitution(item.name)) ?? 0) + 1)
    return new Set([...counts].filter(([, count]) => count > 1).map(([name]) => name))
  }, [data])
  const query = normalizeInstitution(input)
  const exactListed = data.some((item) => normalizeInstitution(item.name) === query)
  const choices = useMemo(() => {
    const matches = data.filter((item) => !query || normalizeInstitution(item.name).includes(query)).slice(0, MATCH_LIMIT).map((item) => item.id)
    const custom = input.trim()
    if (custom && !exactListed) matches.unshift(`${CUSTOM_PREFIX}${custom}`)
    return matches
  }, [data, input, query, exactListed])
  const selected = valueKey(value)
  const label = (key: string) => key.startsWith(CUSTOM_PREFIX) ? key.slice(CUSTOM_PREFIX.length) : byId.get(key)?.name ?? (key === value.institutionId ? value.institution : key)

  function choose(key: string | null) {
    if (!key) { setInput(""); onChange({ institution: "" }); return }
    if (key.startsWith(CUSTOM_PREFIX)) {
      const name = key.slice(CUSTOM_PREFIX.length)
      setInput(name)
      onChange({ institution: name })
      return
    }
    const item = byId.get(key)
    if (!item) return
    setInput(item.name)
    // Keep the chosen campus when the same institution is picked again.
    onChange(key === value.institutionId ? { ...value, institution: item.name } : { institution: item.name, institutionId: item.id })
  }

  const latest = useRef({ data, onChange })
  useEffect(() => { latest.current = { data, onChange } })
  useEffect(() => {
    const element = anchor.current
    const fill = (event: Event) => {
      const next: unknown = (event as CustomEvent).detail
      const { data: list, onChange: update } = latest.current
      if (typeof next === "string") {
        const picked = institutionFromDirectory(next, list)
        setInput(picked.institution)
        update(picked)
      } else if (next && typeof next === "object" && typeof (next as InstitutionValue).institution === "string") {
        const picked = next as InstitutionValue
        setInput(picked.institution)
        update(picked)
      }
    }
    element?.addEventListener("dev-autofill-institution", fill)
    return () => element?.removeEventListener("dev-autofill-institution", fill)
  }, [])

  return <div ref={anchor} data-dev-institution aria-label="Institution" className="space-y-2">
    <Combobox items={choices} filteredItems={choices} value={selected} onValueChange={(next: string | null) => choose(next)} inputValue={input} onInputValueChange={setInput} itemToStringLabel={label}>
      <ComboboxInput id="institution" aria-label="Institution" placeholder="Search institutions" maxLength={200} showClear className={`w-full bg-background${variant === "soft" ? " rounded-xl" : ""}`} />
      <ComboboxContent>
        {isPending && <p role="status" className="px-3 py-2 text-sm text-muted-foreground">Loading institutions...</p>}
        {isError && <p className="px-3 py-2 text-sm text-muted-foreground">Directory unavailable. You can still enter an institution. <button type="button" className="underline" onClick={() => refetch()}>Retry</button></p>}
        {!isPending && !choices.length && <p className="px-3 py-2 text-sm text-muted-foreground">No institutions found.</p>}
        <ComboboxList>{(key: string) => {
          const item = byId.get(key)
          const hint = item && sharedNames.has(normalizeInstitution(item.name)) ? institutionRegions(item).join(", ") : item?.campuses ? `${item.campuses.length} campuses` : ""
          return <ComboboxItem key={key} value={key}>
            <span className="min-w-0 truncate">{label(key)}</span>
            {key.startsWith(CUSTOM_PREFIX) ? <span className="ml-auto shrink-0 text-xs text-muted-foreground">Use custom name</span> : hint ? <span className="ml-auto shrink-0 text-xs text-muted-foreground">{hint}</span> : null}
          </ComboboxItem>
        }}</ComboboxList>
      </ComboboxContent>
    </Combobox>
  </div>
}
