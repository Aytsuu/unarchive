import assert from "node:assert/strict"
import { test } from "node:test"
import { notificationReceivedLabel } from "../apps/web/lib/notifications/received-label.ts"

const now = new Date(2026, 10, 28, 15, 0, 0)

function ago(ms: number) {
  return new Date(now.getTime() - ms)
}

test("recent notifications use a short relative label", () => {
  assert.equal(notificationReceivedLabel(now, now), "Just now")
  assert.equal(notificationReceivedLabel(ago(59_000), now), "Just now")
  assert.equal(notificationReceivedLabel(ago(60_000), now), "1m")
  assert.equal(notificationReceivedLabel(ago(59 * 60_000), now), "59m")
  assert.equal(notificationReceivedLabel(ago(60 * 60_000), now), "1h ago")
  assert.equal(notificationReceivedLabel(ago(23 * 60 * 60_000), now), "23h ago")
  assert.equal(notificationReceivedLabel(ago(24 * 60 * 60_000), now), "1d")
  assert.equal(notificationReceivedLabel(ago(6 * 24 * 60 * 60_000), now), "6d")
  assert.equal(notificationReceivedLabel(ago(7 * 24 * 60 * 60_000), now), "1w")
  assert.equal(notificationReceivedLabel(ago(13 * 24 * 60 * 60_000), now), "1w")
  assert.equal(notificationReceivedLabel(ago(14 * 24 * 60 * 60_000), now), "2w")
  assert.equal(notificationReceivedLabel(ago(27 * 24 * 60 * 60_000), now), "3w")
})

test("a notification from a past month shows the short month and day", () => {
  assert.equal(notificationReceivedLabel(ago(28 * 24 * 60 * 60_000), now), "Oct 31")
  assert.equal(notificationReceivedLabel(new Date(2026, 0, 5, 9, 0, 0), now), "Jan 5")
})

test("a notification from a past year adds the year", () => {
  assert.equal(notificationReceivedLabel(new Date(2025, 0, 5, 9, 0, 0), now), "Jan 5, 2025")
  assert.equal(notificationReceivedLabel(new Date(2024, 11, 31, 23, 0, 0), now), "Dec 31, 2024")
})

test("a clock slightly ahead still reads as just now", () => {
  assert.equal(notificationReceivedLabel(new Date(now.getTime() + 5_000), now), "Just now")
})
