import { recordReadRequest } from "@/lib/projects/read-route"

// Deprecated alias of /reads, kept for one release so pages loaded before the rename keep counting.
export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return recordReadRequest(request, context)
}
