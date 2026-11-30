import { revalidateTag } from "next/cache"
import { db, mongoClient } from "@/lib/mongodb"
import { authorizeMetricsWrite, metricsError, metricsSuccess } from "@/lib/projects/metrics-api"
import { setProjectStar } from "@/lib/projects/metrics"
import { projectCountsTag } from "@/lib/projects/project-detail-types"

async function setStar(request: Request, context: { params: Promise<{ id: string }> }, starred: boolean) {
  try {
    const authorized = await authorizeMetricsWrite(request, (await context.params).id, "star")
    if (authorized.response) return authorized.response
    const result = await setProjectStar(db, authorized.projectId, authorized.userId, starred, mongoClient)
    // Guests and the cached page read public counts; a star is rare enough to expire them right away.
    try { revalidateTag(projectCountsTag(authorized.projectId.toHexString()), { expire: 0 }) } catch { console.error("Project counts cache invalidation failed") }
    return metricsSuccess(result)
  } catch {
    console.error("Project star could not be updated")
    return metricsError("Unable to update your star. Please try again.", 500)
  }
}

export function PUT(request: Request, context: { params: Promise<{ id: string }> }) { return setStar(request, context, true) }
export function DELETE(request: Request, context: { params: Promise<{ id: string }> }) { return setStar(request, context, false) }
