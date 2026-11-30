import { NextResponse, type NextRequest } from "next/server"
import { earlyAccessEnabled, isEarlyAccessPublicPath } from "./lib/early-access.ts"

// Early-access gate (EARLY_ACCESS_MODE, see lib/early-access.ts). While it is on, everything
// except the landing page, the legal pages and their static files answers 404 with noindex.
const NOT_FOUND_HEADERS = { "x-robots-tag": "noindex, nofollow", "cache-control": "no-store" }

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (!earlyAccessEnabled() || isEarlyAccessPublicPath(pathname)) return NextResponse.next()
  if (pathname === "/api" || pathname.startsWith("/api/")) return NextResponse.json({ error: "Not found" }, { status: 404, headers: NOT_FOUND_HEADERS })
  // No route matches this path, so Next renders the app's 404 page with a 404 status.
  const notFound = request.nextUrl.clone()
  notFound.pathname = "/_early-access/not-found"
  notFound.search = ""
  return NextResponse.rewrite(notFound, { headers: NOT_FOUND_HEADERS })
}

export const config = {
  // Static build output never needs the gate.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
