"use client"

import { useState, useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { HugeiconsIcon } from "@hugeicons/react"
import { Copy01Icon } from "@hugeicons/core-free-icons"
import { createCitation, type CitationInput } from "@/lib/projects/citation"
import { citationUrlForOrigin } from "@/lib/projects/citation-url"

const subscribeToOrigin = () => () => {}
const browserOrigin = () => window.location.origin
const serverOrigin = () => null

export function CitationBody({
  props,
  copyCitation,
  status,
}: {
  props: CitationInput
  copyCitation: () => Promise<void>
  status: string
}) {
  const pageOrigin = useSyncExternalStore(subscribeToOrigin, browserOrigin, serverOrigin)
  const url = citationUrlForOrigin(props.url ?? "", pageOrigin, process.env.NODE_ENV === "production")
  const citation = createCitation({ ...props, url })

  if (!citation.ok) {
    return <p className="mt-3 text-sm text-muted-foreground">Citation unavailable. Missing or invalid: {citation.missing.join(", ")}.</p>
  }

  return (
    <>
      <p className="mt-3 line-clamp-4 wrap-anywhere text-sm leading-relaxed text-muted-foreground">
        {citation.beforeTitle}<em>{citation.title}</em>{citation.afterTitle}
      </p>
      <Button type="button" variant="secondary" onClick={copyCitation} className="mt-4 w-full">
        <HugeiconsIcon icon={Copy01Icon} size={16} data-icon="inline-start" aria-hidden="true" />
        Copy citation
      </Button>
      <p role="status" aria-live="polite" className="mt-2 text-xs text-muted-foreground">{status}</p>
    </>
  )
}

export function ProjectCitation(props: CitationInput) {
  const pageOrigin = useSyncExternalStore(subscribeToOrigin, browserOrigin, serverOrigin)
  const url = citationUrlForOrigin(props.url ?? "", pageOrigin, process.env.NODE_ENV === "production")
  const citation = createCitation({ ...props, url })
  const [status, setStatus] = useState("")

  async function copyCitation() {
    if (!citation.ok) return
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable")
      await navigator.clipboard.writeText(citation.text)
      setStatus("Citation copied.")
    } catch {
      setStatus("Unable to copy automatically. Select and copy the citation text instead.")
    }
  }

  return (
    <section aria-labelledby="cite-heading" className="rounded-[20px] border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 id="cite-heading" className="text-base font-medium">Cite this project</h2>
        <Badge variant="secondary" className="rounded-4xl px-2 py-0.5 text-xs font-medium">APA</Badge>
      </div>
      <CitationBody props={props} copyCitation={copyCitation} status={status} />
    </section>
  )
}


