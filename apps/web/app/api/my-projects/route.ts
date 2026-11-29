import { ObjectId } from "mongodb"
import { connection } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/mongodb"
import { metricsError } from "@/lib/projects/metrics-api"
import { getListingMetrics, getOwnedProjects } from "@/lib/projects/listing"
import { getSavedProjectIds } from "@/lib/projects/saved"

export async function GET(request: Request) {
  await connection()
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session) return metricsError("Please sign in to continue.", 401)
    const listing = await getOwnedProjects(session.user.id)
    const ids = listing.projects.map((project) => new ObjectId(project.id))
    const [metrics, saved] = await Promise.all([
      getListingMetrics(listing.projects.map((project) => project.id)),
      getSavedProjectIds(db, ids, session.user.id),
    ])
    const projects = listing.projects.map((project) => ({
      ...project,
      reads: metrics.reads.get(project.id) ?? 0,
      // Pre-rename alias of `reads`, kept for one release.
      views: metrics.reads.get(project.id) ?? 0,
      stars: metrics.stars.get(project.id) ?? 0,
      saved: saved.has(project.id),
    }))
    return Response.json({ success: true, data: { projects } }, { headers: { "Cache-Control": "private, no-store" } })
  } catch {
    console.error("Owned projects could not be retrieved")
    return metricsError("Unable to load your projects. Please try again.", 503)
  }
}
