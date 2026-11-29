import { createHash, randomBytes, randomUUID } from "node:crypto"
import { hasModeratorAccess } from "./access.mjs"

const COLLECTION = "moderatorApiKeys"
const DAY_MS = 24 * 60 * 60 * 1000
const EXPIRY_DAYS = { "30": 30, "90": 90, "365": 365, never: null }
const KEY_PATTERN = /^unarc_[A-Za-z0-9_-]{43}$/

function digest(secret) {
  return createHash("sha256").update(secret).digest("hex")
}

function activeFilter(now) {
  return { revokedAt: null, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }
}

function publicKey(record) {
  return {
    id: record._id,
    name: record.name,
    snippet: record.snippet,
    createdAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt?.toISOString() ?? null,
    lastUsedAt: record.lastUsedAt?.toISOString() ?? null,
  }
}

export function validApiKeyInput(name, expiry) {
  return typeof name === "string" && name.trim().length > 0 && name.trim().length <= 100 &&
    typeof expiry === "string" && Object.hasOwn(EXPIRY_DAYS, expiry)
}

export async function createApiKey(db, { ownerId, name, expiry }) {
  if (typeof ownerId !== "string" || !ownerId.trim() || !validApiKeyInput(name, expiry)) throw new Error("Invalid API key request")
  const secret = `unarc_${randomBytes(32).toString("base64url")}`
  const now = new Date()
  const days = EXPIRY_DAYS[expiry]
  const record = {
    _id: randomUUID(), ownerId, name: name.trim(), hash: digest(secret),
    snippet: `unarc_...${secret.slice(-4)}`, createdAt: now,
    expiresAt: days === null ? null : new Date(now.getTime() + days * DAY_MS),
    lastUsedAt: null, revokedAt: null,
  }
  const collection = db.collection(COLLECTION)
  await collection.createIndex({ hash: 1 }, { unique: true })
  await collection.insertOne(record)
  return { key: publicKey(record), secret }
}

export async function listApiKeys(db, ownerId) {
  const records = await db.collection(COLLECTION).find({ ownerId, ...activeFilter(new Date()) }).sort({ createdAt: -1 }).toArray()
  return records.map(publicKey)
}

export async function revokeApiKey(db, ownerId, id) {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return false
  const result = await db.collection(COLLECTION).updateOne({ _id: id, ownerId, revokedAt: null }, { $set: { revokedAt: new Date() } })
  return result.modifiedCount === 1
}

export async function authenticateApiKey(db, secret) {
  if (typeof secret !== "string" || !KEY_PATTERN.test(secret)) return null
  const collection = db.collection(COLLECTION)
  const record = await collection.findOne({ hash: digest(secret), ...activeFilter(new Date()) })
  if (!record || !(await hasModeratorAccess(db, record.ownerId))) return null
  const result = await collection.updateOne({ _id: record._id, ...activeFilter(new Date()) }, { $set: { lastUsedAt: new Date() } })
  return result.matchedCount === 1 ? { ownerId: record.ownerId, keyId: record._id } : null
}
