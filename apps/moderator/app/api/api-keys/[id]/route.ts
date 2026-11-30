import { connection } from "next/server"
import { revokeApiKey } from "@unarchive/domain/api-keys"
import { db } from "@unarchive/server/mongodb"
import { claimKeyRequest, errorResponse, moderatorForRequest, noStore, validOrigin } from "../_shared"

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection()
  if (!validOrigin(request)) return errorResponse("Invalid request origin.", 403)
  try {
    const user = await moderatorForRequest(request)
    if (!user) return errorResponse("Moderator access is required.", 403)
    const retry = await claimKeyRequest(user.id)
    if (retry) return errorResponse("Too many requests. Please try again later.", 429, { "Retry-After": String(retry) })
    const { id } = await params
    if (!(await revokeApiKey(db, user.id, id))) return errorResponse("API key not found.", 404)
    return new Response(null, { status: 204, headers: noStore })
  } catch {
    console.error("API key could not be revoked")
    return errorResponse("Unable to revoke the API key. Please try again.", 503)
  }
}
