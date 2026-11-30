"use client"

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { startTransition, useMemo, useState, type RefObject } from "react"
import { normalizeInstitution, useInstitutionIndex } from "@/components/institutions/institution-catalog"
import { institutionRegions } from "@/lib/institutions/catalog"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

const MATCH_LIMIT = 40
const overlayAvoidance = { side: "flip" as const, align: "shift" as const, fallbackAxisSide: "none" as const }

export function InstitutionsFilter({ value, onChange, anchor }: { value: string[]; onChange: (value: string[]) => void; anchor?: RefObject<Element | null> }) {
  const [selected, setSelected] = useState(value)
  const [input, setInput] = useState("")
  // When the selection in the URL changes (back/forward, a link, a reset), show it.
  const valueKey = value.join("\0")
  const [syncedKey, setSyncedKey] = useState(valueKey)
  if (syncedKey !== valueKey) {
    setSyncedKey(valueKey)
    setSelected(valueKey === "" ? [] : valueKey.split("\0"))
  }
  const { data, index, isError, isPending, refetch } = useInstitutionIndex()
  // Options are institution ids (every campus of an institution is one option). Older links may hold
  // plain names; those stay as chips showing the name.
  const options = useMemo(() => (data ?? []).map((item) => ({ id: item.id, name: item.name, key: normalizeInstitution(item.name) })), [data])
  const sharedNames = useMemo(() => {
    const counts = new Map<string, number>()
    for (const option of options) counts.set(option.key, (counts.get(option.key) ?? 0) + 1)
    return counts
  }, [options])
  const query = normalizeInstitution(input)
  const choices = useMemo(() => {
    const matches = query ? options.filter((option) => option.key.includes(query)) : options
    return matches.slice(0, MATCH_LIMIT).map((option) => option.id)
  }, [options, query])
  const label = (value: string) => index.get(value)?.name ?? value
  const hint = (value: string) => {
    const item = index.get(value)
    if (!item || (sharedNames.get(normalizeInstitution(item.name)) ?? 0) < 2) return ""
    return institutionRegions(item).join(", ")
  }

  function change(next: string[]) {
    setSelected(next)
    setInput("")
    startTransition(() => onChange(next))
  }

  return (
    <Combobox multiple items={choices} filteredItems={choices} value={selected} onValueChange={change} inputValue={input} onInputValueChange={setInput} itemToStringLabel={label} limit={MATCH_LIMIT}>
      <ComboboxChips aria-label="Institutions" className="w-full bg-background">
        {selected.map((institution) => (
          <ComboboxChip key={institution} showRemove={false} aria-label={label(institution)} className="gap-1 bg-secondary pr-1 text-secondary-foreground">
            {label(institution)}
            <ComboboxPrimitive.ChipRemove aria-label={`Remove ${label(institution)}`} className="flex size-4 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <HugeiconsIcon icon={Cancel01Icon} size={12} aria-hidden="true" />
            </ComboboxPrimitive.ChipRemove>
          </ComboboxChip>
        ))}
        <ComboboxChipsInput aria-label="Search institutions" placeholder={selected.length ? "" : "Search institutions"} />
      </ComboboxChips>
      <ComboboxContent
        data-filter-overlay=""
        anchor={anchor}
        side="left"
        sideOffset={8}
        align="start"
        positionMethod="fixed"
        collisionAvoidance={overlayAvoidance}
        className="z-[60]"
      >
        {isPending && <p role="status" className="px-3 py-2 text-sm text-muted-foreground">Loading institutions...</p>}
        {isError && <p className="px-3 py-2 text-sm text-muted-foreground">Directory unavailable. <button type="button" className="underline" onClick={() => refetch()}>Retry</button></p>}
        <ComboboxEmpty>No institutions found.</ComboboxEmpty>
        <ComboboxList>
          {(id: string) => (
            <ComboboxItem key={id} value={id}>
              <span className="min-w-0 truncate">{label(id)}</span>
              {hint(id) && <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground">{hint(id)}</span>}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
