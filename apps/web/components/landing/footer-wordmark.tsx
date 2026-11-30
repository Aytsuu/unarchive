"use client"

import { useEffect, useState } from "react"

const LIGHT_FALLBACK = "rgba(100, 70, 180, 0.6)"
const DARK_FALLBACK = "rgba(180, 160, 240, 0.6)"

// Resolves any CSS colour (oklch included) to "r, g, b" via a 1x1 canvas.
function toRgb(color: string): [number, number, number] | null {
  if (!color) return null
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

/**
 * The existing large "Unarchive" footer text, filled with a fine dot grid
 * (spacefs-style): transparent text + background-clip: text + a bottom fade mask.
 * Layout comes entirely from the className passed in, so the element keeps its
 * original size and position; only the fill changes.
 */
export function FooterWordmark({ className }: { className?: string }) {
  const [dot, setDot] = useState(LIGHT_FALLBACK)

  useEffect(() => {
    const root = document.documentElement
    const update = () => {
      const dark = root.classList.contains("dark")
      const rgb = toRgb(getComputedStyle(root).getPropertyValue("--primary").trim())
      if (!rgb) return setDot(dark ? DARK_FALLBACK : LIGHT_FALLBACK)
      const [r, g, b] = dark ? rgb.map((c) => Math.round(c + (255 - c) * 0.35)) : rgb
      setDot(`rgba(${r}, ${g}, ${b}, ${dark ? 0.6 : 0.55})`)
    }
    update()
    const mo = new MutationObserver(update)
    mo.observe(root, { attributes: true, attributeFilter: ["class", "style"] })
    return () => mo.disconnect()
  }, [])

  return (
    <p
      aria-hidden="true"
      className={className}
      style={{
        color: "transparent",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        backgroundImage: `radial-gradient(circle at center, ${dot} 0.9px, transparent 1.25px)`,
        backgroundSize: "4px 4px",
        WebkitMaskImage: "linear-gradient(180deg, #000 15%, transparent 100%)",
        maskImage: "linear-gradient(180deg, #000 15%, transparent 100%)",
      }}
    >
      Unarchive
    </p>
  )
}
