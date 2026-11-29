import { ObjectId } from "mongodb"
import { connection } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/mongodb"
import { getPublicCounts } from "@/lib/projects/detail"
import { getProjectMetrics } from "@/lib/projects/metrics"
import { metricsError, metricsSuccess } from "@/lib/projects/metrics-api"
import { claimMetricsAttempt } from "@/lib/projects/metrics-rate-limit"
import { getProjectSaved } from "@/lib/projects/saved"

// Per-visitor state for the project page, which is otherwise the same for everyone and cached.
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await context.params
  if (!/^[a-f\d]{24}$/i.test(id)) return metricsError("Project not found.", 404)
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session) return metricsSuccess({ ...await getPublicCounts(id), starred: false, saved: false, isOwner: false, signedIn: false })
    const retryAfter = await claimMetricsAttempt(db, session.user.id, "metrics-status")
    if (retryAfter) return metricsError("Too many requests. Please try again later.", 429, { "Retry-After": String(retryAfter) })
    const projectId = new ObjectId(id)
    const project = await db.collection<{ ownerId?: string }>("projects").findOne({ _id: projectId, withdrawnAt: { $exists: false } }, { projection: { ownerId: 1 }, maxTimeMS: 3000 })
    if (!project) return metricsError("Project not found.", 404)
    const [metrics, saved] = await Promise.all([
      getProjectMetrics(db, projectId, session.user.id),
      getProjectSaved(db, projectId, session.user.id),
    ])
    return metricsSuccess({ ...metrics, saved, isOwner: project.ownerId === session.user.id, signedIn: true })
  } catch {
    console.error("Project metrics could not be retrieved")
    return metricsError("Unable to load project metrics.", 503)
  }
}
