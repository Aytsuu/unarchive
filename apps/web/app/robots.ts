import type { MetadataRoute } from "next"
import { earlyAccessEnabled } from "@/lib/early-access"

export default function robots(): MetadataRoute.Robots {
  if (!earlyAccessEnabled()) return { rules: { userAgent: "*", allow: "/", disallow: "/api/" } }
  // Early access: only the landing page and the legal pages may be crawled.
  return { rules: { userAgent: "*", allow: ["/$", "/privacy", "/terms", "/assets/", "/_next/"], disallow: "/" } }
}
