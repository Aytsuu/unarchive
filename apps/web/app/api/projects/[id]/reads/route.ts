import { recordReadRequest } from "@/lib/projects/read-route"

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return recordReadRequest(request, context)
}
