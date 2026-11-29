import assert from "node:assert/strict"
import { test } from "node:test"
import { notificationPopoverPhase, savedPopoverPhase } from "../apps/web/lib/home/popover-phase.ts"

test("saved projects stay on a loading state until the first result settles", () => {
  assert.equal(savedPopoverPhase({ fetched: false, fetching: false, failed: false, count: 0 }), "loading")
  assert.equal(savedPopoverPhase({ fetched: true, fetching: true, failed: false, count: 0 }), "loading")
  assert.equal(savedPopoverPhase({ fetched: true, fetching: false, failed: false, count: 0 }), "empty")
  assert.equal(savedPopoverPhase({ fetched: true, fetching: true, failed: false, count: 2 }), "ready")
})

test("notifications do not treat an unread summary as an empty inbox", () => {
  assert.equal(notificationPopoverPhase({ open: true, listed: false, failed: false, count: 0 }), "loading")
  assert.equal(notificationPopoverPhase({ open: true, listed: true, failed: false, count: 0 }), "empty")
  assert.equal(notificationPopoverPhase({ open: true, listed: true, failed: false, count: 4 }), "ready")
  assert.equal(notificationPopoverPhase({ open: false, listed: false, failed: false, count: 0 }), "idle")
})
