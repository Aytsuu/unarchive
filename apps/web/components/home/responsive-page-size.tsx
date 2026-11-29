"use client"

import { useEffect } from "react"
import { parseListingParams } from "@/lib/projects/listing-params.mjs"
import { pageSizeForWidth } from "@/lib/projects/listing-viewport.mjs"
import { usePathname, useSearchParams } from "next/navigation"

// The listing queries already derive the page size from the viewport, so the URL only needs fixing when it
// carries an explicit size that no longer fits. history.replaceState keeps useSearchParams in sync without
// another server render. Pass null as the state: Next ignores (does not sync) calls whose state
// already carries its internal __NA flag, such as window.history.state.
export function ResponsivePageSize() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { pageSize } = parseListingParams(searchParams)
  const hasExplicitSize = searchParams.has("size")

  useEffect(() => {
    function updatePageSize() {
      if (!hasExplicitSize) return
      const size = pageSizeForWidth(window.innerWidth)
      if (size === pageSize) return
      const params = new URLSearchParams(searchParams.toString())
      params.set("size", String(size))
      params.delete("page")
      window.history.replaceState(null, "", `${pathname}?${params.toString()}`)
    }
    updatePageSize()
    window.addEventListener("resize", updatePageSize)
    return () => window.removeEventListener("resize", updatePageSize)
  }, [hasExplicitSize, pageSize, pathname, searchParams])
  return null
}
