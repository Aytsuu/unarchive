"use client"

import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"

// 15 lines of the abstract's own line height (leading-[26px]); `lh` follows that token, and blank
// lines count because the text keeps its newlines (whitespace-pre-wrap).
const CLAMPED: CSSProperties = { maxHeight: "15lh", overflow: "hidden" }
// The last four visible lines fade progressively to transparent. A mask (not a colour overlay) works in both themes.
const FADE = "linear-gradient(to bottom, #000 calc(100% - 4lh), transparent)"
const FADED: CSSProperties = { ...CLAMPED, maskImage: FADE, WebkitMaskImage: FADE }

export function ProjectAbstract({ text }: { text: string }) {
  const id = useId()
  const textRef = useRef<HTMLParagraphElement>(null)
  const sectionRef = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflowing, setOverflowing] = useState(false)

  // Clamped by default (also on the server), so nothing shifts; the fade and button appear only when text is cut off.
  useEffect(() => {
    const element = textRef.current
    if (!element || expanded) return
    const measure = () => setOverflowing(element.scrollHeight > element.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [expanded, text])

  function collapse() {
    setExpanded(false)
    const top = sectionRef.current?.getBoundingClientRect().top
    if (top !== undefined && top < 0) sectionRef.current?.scrollIntoView({ block: "start" })
  }

  return (
    <div ref={sectionRef} className="relative mt-4 max-w-[68ch]">
      <p
        id={id}
        ref={textRef}
        className="whitespace-pre-wrap wrap-break-word text-base leading-[26px]"
        style={expanded ? undefined : overflowing ? FADED : CLAMPED}
      >
        {text}
      </p>
      {overflowing && !expanded && (
        <div className="absolute inset-x-0 bottom-0 flex justify-center">
          <Button type="button" variant="outline" size="sm" className="bg-background" aria-expanded={false} aria-controls={id} onClick={() => setExpanded(true)}>
            Read more
            <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.5} data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      )}
      {overflowing && expanded && (
        <div className="mt-4 flex justify-center">
          <Button type="button" variant="outline" size="sm" aria-expanded aria-controls={id} onClick={collapse}>
            Show less
            <HugeiconsIcon icon={ArrowUp01Icon} size={16} strokeWidth={1.5} data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  )
}
