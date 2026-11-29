import { hasModeratorAccess } from "@unarchive/domain/access"
import { sameOrigin } from "@/lib/legal/origin"
import { db } from "@unarchive/server/mongodb"
import { auth } from "../../../lib/auth"

export const noStore = { "Cache-Control": "no-store" }

export function errorResponse(error: string, status: number, extra?: Record<string, string>) {
  return Response.json({ error }, { status, headers: { ...noStore, ...extra } })
}

export function validOrigin(request: Request) {
  if (process.env.NODE_ENV !== "production") return sameOrigin(request)
  try {
    const expected = new URL(process.env.MODERATOR_APP_URL || "").origin
    return request.headers.get("origin") === expected
  } catch { return false }
}

export async function moderatorForRequest(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) return null
  return await hasModeratorAccess(db, session.user.id) ? session.user : null
}

let rateLimitIndex: Promise<string> | undefined

// Per-user fixed-window rate limit, stored in MongoDB so it applies across server instances.
export async function claimKeyRequest(userId: string) {
  const collection = db.collection<{ _id: string; count: number; expiresAt: Date }>("moderatorApiKeyRateLimit")
  rateLimitIndex ??= collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((error: unknown) => { rateLimitIndex = undefined; throw error })
  await rateLimitIndex
  const now = new Date()
  const expired = { $lte: [{ $ifNull: ["$expiresAt", new Date(0)] }, now] }
  const filter = { _id: userId }
  const update = [{ $set: {
    count: { $cond: [expired, 1, { $add: [{ $ifNull: ["$count", 0] }, 1] }] },
    expiresAt: { $cond: [expired, new Date(now.getTime() + 60_000), "$expiresAt"] },
  } }]
  let record
  try { record = await collection.findOneAndUpdate(filter, update, { upsert: true, returnDocument: "after" }) }
  catch (error) {
    if (!(typeof error === "object" && error !== null && "code" in error && error.code === 11000)) throw error
    record = await collection.findOneAndUpdate(filter, update, { returnDocument: "after" })
  }
  if (!record) throw new Error("Unable to apply API key rate limit")
  return record.count > 30 ? Math.max(1, Math.ceil((record.expiresAt.getTime() - now.getTime()) / 1000)) : 0
}
