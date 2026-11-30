export function canonicalProjectUrl(baseUrl: string, projectId: string, version?: number): string {
  if (!/^[a-f\d]{24}$/i.test(projectId)) return ""
  if (version !== undefined && (!Number.isSafeInteger(version) || version < 1)) return ""
  try {
    const base = new URL(baseUrl)
    if (!["http:", "https:"].includes(base.protocol) || base.username || base.password) return ""
    return new URL(`/projects/${projectId.toLowerCase()}${version === undefined ? "" : `/v/${version}`}`, base.origin).href
  } catch {
    return ""
  }
}

// Origins a development page may be reached on: the same defaults as DEV_TRUSTED_ORIGINS in
// packages/server/auth-config.ts, which is server-only. tests/citation-url.test.mts keeps the
// two lists equal. The extra DEV_TRUSTED_ORIGINS env var is server-side and not visible here.
export const CITATION_DEV_ORIGINS = ["http://localhost:*", "http://127.0.0.1:*", "http://[::1]:*", "https://*.ngrok-free.dev"] as const

// "scheme://host[:port]", where host may start with "*." and port may be "*".
function matchesPattern(origin: URL, pattern: string): boolean {
  const match = /^(https?):\/\/(\*\.)?(\[[^\]]+\]|[^/:*]+)(?::(\*|\d+))?$/i.exec(pattern.trim())
  if (!match) return false
  const [, scheme, wildcard, host, port] = match
  if (!scheme || !host) return false
  if (origin.protocol !== `${scheme.toLowerCase()}:`) return false
  const hostname = origin.hostname.toLowerCase()
  const base = host.toLowerCase()
  if (wildcard ? !(hostname.endsWith(`.${base}`) && hostname.length > base.length + 1) : hostname !== base) return false
  return port === "*" || origin.port === (port ?? "")
}

/**
 * The citation URL as seen from the page's own origin. Outside production, a canonical project
 * URL built from BETTER_AUTH_URL is moved onto the origin the page was opened on (localhost
 * stays localhost, an ngrok tunnel gives the tunnel) when that origin is a trusted dev origin.
 * In production, or for any other origin, the canonical URL is returned unchanged.
 */
export function citationUrlForOrigin(url: string, pageOrigin: string | null | undefined, production: boolean, trusted: readonly string[] = CITATION_DEV_ORIGINS): string {
  if (production || !url || !pageOrigin) return url
  try {
    const canonical = new URL(url)
    const origin = new URL(pageOrigin)
    if (!["http:", "https:"].includes(origin.protocol) || origin.username || origin.password) return url
    if (!/^\/projects\/[a-f\d]{24}(\/v\/\d+)?$/.test(canonical.pathname)) return url
    if (!trusted.some((pattern) => matchesPattern(origin, pattern))) return url
    return new URL(`${canonical.pathname}${canonical.search}`, origin.origin).href
  } catch {
    return url
  }
}
