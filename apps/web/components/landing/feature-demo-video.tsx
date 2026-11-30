"use client"

import { useEffect, useRef } from "react"

/**
 * Muted looping demo for a landing feature card. It plays only while on screen.
 */
export function FeatureDemoVideo({ name }: { name: string }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void video.play().catch(() => {})
      else video.pause()
    }, { threshold: 0.25 })
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  const base = `/assets/demos/${name}`
  return (
    <div className="aspect-16/10 w-full overflow-hidden rounded-2xl bg-background">
      <video
        ref={ref}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        poster={`${base}.jpg`}
        aria-hidden="true"
        className="size-full object-cover"
      >
        <source src={`${base}.webm`} type="video/webm" />
        <source src={`${base}.mp4`} type="video/mp4" />
      </video>
    </div>
  )
}
