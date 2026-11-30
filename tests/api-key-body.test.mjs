import assert from "node:assert/strict"
import test from "node:test"
import { readBoundedJson } from "../apps/moderator/app/api/api-keys/_body.mjs"

function requestFromChunks(chunks, headers = {}) {
  let index = 0
  let canceled = false
  const body = new ReadableStream({
    pull(controller) {
      if (index === chunks.length) return controller.close()
      controller.enqueue(chunks[index++])
    },
    cancel() { canceled = true },
  })
  return { request: new Request("http://localhost/api/api-keys", { method: "POST", body, headers, duplex: "half" }), canceled: () => canceled }
}

test("parses a bounded body including UTF-8 characters split between chunks", async () => {
  const bytes = new TextEncoder().encode('{"name":"Café","expiry":"30"}')
  const accent = bytes.indexOf(0xc3)
  const { request } = requestFromChunks([bytes.slice(0, accent + 1), bytes.slice(accent + 1)])
  assert.deepEqual(await readBoundedJson(request), { name: "Café", expiry: "30" })
})

test("rejects oversized content lengths before reading", async () => {
  const { request } = requestFromChunks([], { "content-length": "4097" })
  await assert.rejects(readBoundedJson(request))
  assert.equal(request.bodyUsed, false)
})

test("rejects and cancels streams exceeding the actual byte limit, even with a small content length", async () => {
  const { request, canceled } = requestFromChunks([new Uint8Array(3000), new Uint8Array(1097)], { "content-length": "5" })
  await assert.rejects(readBoundedJson(request))
  assert.equal(canceled(), true)
})

test("rejects malformed JSON and malformed UTF-8", async () => {
  const json = requestFromChunks([new TextEncoder().encode("{")])
  await assert.rejects(readBoundedJson(json.request))
  const utf8 = requestFromChunks([new Uint8Array([0xff])])
  await assert.rejects(readBoundedJson(utf8.request))
})
