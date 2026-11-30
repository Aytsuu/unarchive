"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { indexInstitutions, parseInstitutionCatalog, type Institution } from "@/lib/institutions/catalog"

export type { Campus, Institution, InstitutionValue } from "@/lib/institutions/catalog"

export function normalizeInstitution(name: string) {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase()
}

export function useInstitutions() {
  return useQuery({
    // v2: one entry per institution with optional campuses (the old key cached the flat list).
    queryKey: ["philippine-institutions", 2],
    staleTime: 60 * 60 * 1000,
    queryFn: async ({ signal }): Promise<Institution[]> => {
      const response = await fetch("/data/philippine-institutions.json", { signal })
      if (!response.ok) throw new Error("Unable to load institutions")
      return parseInstitutionCatalog(await response.json())
    },
  })
}

/** The directory keyed by institution id. */
export function useInstitutionIndex() {
  const query = useInstitutions()
  const index = useMemo(() => indexInstitutions(query.data ?? []), [query.data])
  return { ...query, index }
}
