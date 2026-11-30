import { db } from "@/lib/mongodb"
import { authorizeMetricsWrite, metricsError, metricsSuccess } from "@/lib/projects/metrics-api"
import { recordProjectRead } from "@/lib/projects/metrics"
import { readIpFromHeaders, trustedReadIpHeader } from "@/lib/projects/read-ip"

// Shared by POST /api/projects/[id]/reads and its pre-rename alias /views.
export async function recordReadRequest(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const authorized = await authorizeMetricsWrite(request, (await context.params).id, "read")
    if (authorized.response) return authorized.response
    const ip = readIpFromHeaders(request.headers, trustedReadIpHeader(process.env), process.env.NODE_ENV)
    const secret = process.env.BETTER_AUTH_SECRET
    if (!ip || !secret) return metricsError("Project read tracking is temporarily unavailable.", 503)
    const reads = await recordProjectRead(db, authorized.projectId, ip, secret)
    // `views` mirrors `reads` for clients loaded before the rename. Remove after one release.
    return metricsSuccess({ reads, views: reads })
  } catch {
    console.error("Project read could not be recorded")
    return metricsError("Unable to record the project read.", 500)
  }
}
