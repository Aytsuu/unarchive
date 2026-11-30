const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY
const MONTH = 4 * WEEK
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function calendarLabel(received: Date, now: Date) {
  const label = `${months[received.getMonth()]} ${received.getDate()}`
  if (received.getFullYear() === now.getFullYear()) return label
  return `${label}, ${received.getFullYear()}`
}

export function notificationReceivedLabel(receivedAt: Date | string, now = new Date()) {
  const received = receivedAt instanceof Date ? receivedAt : new Date(receivedAt)
  const elapsed = now.getTime() - received.getTime()
  if (!Number.isFinite(elapsed)) return ""
  if (elapsed < MINUTE) return "Just now"
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m`
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h ago`
  if (elapsed < WEEK) return `${Math.floor(elapsed / DAY)}d`
  if (elapsed < MONTH) return `${Math.floor(elapsed / WEEK)}w`
  return calendarLabel(received, now)
}
