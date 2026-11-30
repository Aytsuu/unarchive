import { devTrustedOrigins } from "@unarchive/server/auth-config"

// Outside production the app is reached on localhost ports and through tunnels such as
// ngrok. A request's Origin is trusted only when it is on the dev list (auth-config.ts,
// plus DEV_TRUSTED_ORIGINS) AND names the host the request actually arrived on, so a
// localhost Origin sent to the ngrok host, or another port's Origin, is rejected.
// Production is unchanged: only BETTER_AUTH_URL.

function parseOrigin(value: string | null): URL | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:" ? url : null
  } catch { return null }
}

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

function isTrustedDevOrigin(origin: URL) {
  return devTrustedOrigins().some((pattern) => matchesPattern(origin, pattern))
}

// The host this request reached. A tunnel that rewrites Host keeps the public host in
// X-Forwarded-Host; ngrok's default keeps it in Host. Browsers cannot set either header.
function arrivalHost(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim()
  const host = forwarded || request.headers.get("host")?.trim()
  if (host) return host.toLowerCase()
  try { return new URL(request.url).host.toLowerCase() } catch { return null }
}

function sameHost(origin: URL, host: string) {
  try { return new URL(`${origin.protocol}//${host}`).host === origin.host } catch { return false }
}

function developmentOrigin(request: Request): string | null {
  const host = arrivalHost(request)
  const header = parseOrigin(request.headers.get("origin"))
  if (header && host && sameHost(header, host) && isTrustedDevOrigin(header)) return header.origin
  // Otherwise expect the origin the request arrived on. A missing or spoofed Origin never
  // equals it (if it did, it would have matched above), so callers reject with 403.
  let arrived: string | null = null
  try { if (host) arrived = new URL(`${new URL(request.url).protocol}//${host}`).origin } catch { arrived = null }
  return arrived && arrived !== header?.origin ? arrived : null
}

export function requestOrigin(request: Request) {
  if (process.env.NODE_ENV !== "production") return developmentOrigin(request)
  try { return new URL(process.env.BETTER_AUTH_URL ?? request.url).origin } catch { return null }
}

export function sameOrigin(request: Request) {
  const origin = requestOrigin(request)
  return origin !== null && request.headers.get("origin") === origin
}
