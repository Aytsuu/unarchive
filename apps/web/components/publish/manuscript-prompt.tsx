"use client"

import { useRef, type ChangeEvent } from "react"
import { File02Icon, FileUploadIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/ui/button"

export function ManuscriptPrompt({ visible, fileName, onFile }: { visible: boolean; fileName?: string; onFile: (file: File) => void }) {
  const uploadInput = useRef<HTMLInputElement>(null)
  if (!visible) return null

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0]
    event.target.value = ""
    if (next) onFile(next)
  }

  return (
    <section id="manuscript-review" aria-label="Manuscript parsing" className="fixed right-4 bottom-4 z-60 max-h-[min(60vh,28rem)] w-[min(360px,calc(100vw-2rem))] overflow-auto rounded-2xl border bg-background p-5 shadow-xl sm:z-40">
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-xs font-medium text-muted-foreground">OPTIONAL</p><h2 className="mt-1 text-base font-semibold leading-snug">Add your manuscript</h2></div>
      </div>
      <p className="mt-2 text-sm leading-5 text-muted-foreground">Find suggestions for your project details from a PDF.</p>
      <input ref={uploadInput} id="manuscript-pdf" type="file" accept=".pdf,application/pdf" onChange={chooseFile} tabIndex={-1} aria-hidden="true" className="sr-only" />
      {fileName ? <div className="mt-4 rounded-xl border bg-muted/30 p-3">
        <div className="flex min-w-0 items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-primary"><HugeiconsIcon icon={File02Icon} size={20} aria-hidden="true" /></span><div className="min-w-0"><p className="truncate text-sm font-medium" title={fileName}>{fileName}</p><p className="mt-0.5 text-xs text-muted-foreground">Opening PDF…</p></div></div>
      </div> : <div className="mt-4 rounded-xl border border-dashed border-border bg-muted/20 p-4 text-center">
        <span className="mx-auto flex size-10 items-center justify-center rounded-xl bg-background text-primary"><HugeiconsIcon icon={FileUploadIcon} size={20} aria-hidden="true" /></span>
        <p className="mt-2 text-sm font-medium">Choose a PDF to get started</p>
        <p className="mt-1 text-xs text-muted-foreground">Up to 100 MB · 300 pages</p>
        <Button type="button" size="sm" onClick={() => uploadInput.current?.click()} className="mt-3">Choose PDF</Button>
      </div>}
      <p className="mt-3 text-xs leading-5 text-muted-foreground">Your PDF stays in this browser and is not uploaded.</p>
    </section>
  )
}
