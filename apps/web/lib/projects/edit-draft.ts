import { institutionPayload, type InstitutionValue } from "../institutions/catalog.ts"

type ValueField = { value: string }
export type ProjectEditDraft = {
  title: string
  abstract: string
  institution: InstitutionValue
  dateStarted: string
  dateEnded: string
  topics: string[]
  links: ValueField[]
  contributors: ValueField[]
  references: { id: string }[]
}

export function prepareProjectEdit(draft: ProjectEditDraft) {
  return {
    title: draft.title.trim(), abstract: draft.abstract.trim(),
    ...institutionPayload(draft.institution), projectType: "thesis" as const,
    dateStarted: draft.dateStarted, dateEnded: draft.dateEnded, topics: [...draft.topics],
    links: draft.links.map((field) => field.value.trim()).filter(Boolean),
    contributors: draft.contributors.map((field) => field.value.trim()).filter(Boolean),
    referenceProjectIds: draft.references.map((reference) => reference.id),
  }
}
