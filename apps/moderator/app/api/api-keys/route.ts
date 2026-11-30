import { connection } from "next/server"
import { createApiKey, listApiKeys, validApiKeyInput } from "@unarchive/domain/api-keys"
import { db } from "@unarchive/server/mongodb"
import { claimKeyRequest, errorResponse, moderatorForRequest, noStore, validOrigin } from "./_shared"
import { readBoundedJson } from "./_body.mjs"

export async function GET(request: Request) {
  await connection()
  try {
    const user = await moderatorForRequest(request)
    if (!user) return errorResponse("Moderator access is required.", 403)
    const retry = await claimKeyRequest(user.id)
    if (retry) return errorResponse("Too many requests. Please try again later.", 429, { "Retry-After": String(retry) })
    return Response.json({ keys: await listApiKeys(db, user.id) }, { headers: noStore })
  } catch {
    console.error("API keys could not be loaded")
    return errorResponse("Unable to load API keys. Please try again.", 503)
  }
}

export async function POST(request: Request) {
  await connection()
  if (!validOrigin(request)) return errorResponse("Invalid request origin.", 403)
  try {
    const user = await moderatorForRequest(request)
    if (!user) return errorResponse("Moderator access is required.", 403)
    const retry = await claimKeyRequest(user.id)
    if (retry) return errorResponse("Too many requests. Please try again later.", 429, { "Retry-After": String(retry) })
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return errorResponse("Invalid API key request.", 400)
    let payload: { name?: unknown; expiry?: unknown }
    try { payload = await readBoundedJson(request) } catch { return errorResponse("Invalid API key request.", 400) }
    if (!payload || typeof payload !== "object" || !validApiKeyInput(payload.name, payload.expiry)) return errorResponse("Enter a name and choose an expiration date.", 400)
    const result = await createApiKey(db, { ownerId: user.id, name: payload.name, expiry: payload.expiry })
    return Response.json(result, { status: 201, headers: noStore })
  } catch {
    console.error("API key could not be created")
    return errorResponse("Unable to create an API key. Please try again.", 503)
  }
}
