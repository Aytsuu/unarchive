// Early-access mode: while it is on, only the landing page and the legal pages (plus the static
// files they load) are served. Every other page and API, including sign-in and /api/auth/**,
// answers 404 with noindex. proxy.ts enforces it; the landing header swaps its Log in / Get Started
// buttons for a notice. No Next.js imports here, so it can be unit tested directly.

type Env = Record<string, string | undefined>

/** Fails closed: production is gated unless EARLY_ACCESS_MODE is exactly "off"; development only when it is "on". */
export function earlyAccessEnabled(env: Env = process.env): boolean {
  const value = env.EARLY_ACCESS_MODE?.trim().toLowerCase()
  return env.NODE_ENV === "production" ? value !== "off" : value === "on"
}

const PUBLIC_PAGES = new Set(["/", "/privacy", "/terms"])
const PUBLIC_FILES = new Set(["/robots.txt", "/sitemap.xml", "/favicon.ico", "/manifest.webmanifest"])
// /_vercel/* carries Vercel Web Analytics and Speed Insights beacons.
const PUBLIC_PREFIXES = ["/_next/", "/_vercel/insights/", "/_vercel/speed-insights/", "/assets/", "/icon", "/apple-icon", "/opengraph-image", "/twitter-image"]

/** Whether a path stays reachable while early-access mode is on. */
export function isEarlyAccessPublicPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname
  if (path === "/api" || path.startsWith("/api/")) return false
  if (PUBLIC_PAGES.has(path) || PUBLIC_FILES.has(path)) return true
  if (PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix))) return true
  // Other files served from public/ (for example /publish/undo-arrow.svg). App routes never end in an extension.
  return /\/[^/]+\.[a-z0-9]{2,5}$/i.test(path)
}
