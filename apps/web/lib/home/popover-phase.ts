export type PopoverPhase = "loading" | "error" | "empty" | "ready"

export function savedPopoverPhase(input: { fetched: boolean; fetching: boolean; failed: boolean; count: number }): PopoverPhase {
  if (!input.fetched || (input.fetching && input.count === 0)) return "loading"
  if (input.failed && input.count === 0) return "error"
  if (input.count === 0) return "empty"
  return "ready"
}

export function notificationPopoverPhase(input: { open: boolean; listed: boolean; failed: boolean; count: number }): PopoverPhase | "idle" {
  if (!input.open) return "idle"
  if (!input.listed) return input.failed ? "error" : "loading"
  if (input.failed && input.count === 0) return "error"
  if (input.count === 0) return "empty"
  return "ready"
}
