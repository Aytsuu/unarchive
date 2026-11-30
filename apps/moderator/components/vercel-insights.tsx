"use client"

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

// Vercel Web Analytics and Speed Insights. Both only send data from a Vercel deployment (never
// from localhost or `next dev`). Pages marked noindex, including the 404 that the early-access
// gate serves for blocked routes, are not counted.
function isNoindexPage() {
  return Boolean(document.querySelector('meta[name="robots"][content*="noindex"]'))
}

function beforeSend<T extends { url: string }>(event: T): T | null {
  return isNoindexPage() ? null : event
}

export function VercelInsights() {
  return <>
    <Analytics beforeSend={(event: BeforeSendEvent) => beforeSend(event)} />
    <SpeedInsights beforeSend={(event) => beforeSend(event)} />
  </>
}
