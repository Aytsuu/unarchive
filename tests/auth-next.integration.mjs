import { fileURLToPath } from "node:url"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { randomUUID } from "node:crypto"
import { createServer as createHttpServer } from "node:http"
import { createServer as createNetServer } from "node:net"
import { setTimeout as delay } from "node:timers/promises"
import { test } from "node:test"
import { MongoClient, ObjectId } from "mongodb"
import { initializeProjectsCollection } from "../scripts/init-projects.mjs"

// Run after `npm run build` with:
// node --env-file=.env.local --test tests/auth-next.integration.mjs
// All email is sent exclusively to the loopback mock and the OTP stays in memory.
test("Next signup sends an OTP and verification establishes the onboarding session", { timeout: 60_000 }, async () => {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error("MONGODB_URI is required")
  const databaseName = `auth_next_test_${randomUUID().replaceAll("-", "")}`
  const mongo = new MongoClient(uri)
  const email = `test-${randomUUID()}@example.invalid`
  const messages = []
  let child
  let server

  try {
    await mongo.connect()
    await initializeProjectsCollection(mongo.db(databaseName))
    server = createHttpServer(async (req, res) => {
      if (req.method !== "POST" || req.url !== "/emails") {
        res.writeHead(404).end()
        return
      }
      let body = ""
      for await (const chunk of req) body += chunk
      try {
        const message = JSON.parse(body)
        const recipients = Array.isArray(message.to) ? message.to : [message.to]
        if (recipients.length !== 1 || recipients[0] !== email) throw new Error("Unexpected mock recipient")
        messages.push(message)
        res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id: randomUUID() }))
      } catch {
        res.writeHead(400, { "content-type": "application/json" }).end(JSON.stringify({ error: "Invalid test request" }))
      }
    })
    await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve))
    const mockPort = server.address().port
    const freePortServer = createNetServer()
    await new Promise((resolve, reject) => freePortServer.once("error", reject).listen(0, "127.0.0.1", resolve))
    const appPort = freePortServer.address().port
    await new Promise((resolve, reject) => freePortServer.close((error) => error ? reject(error) : resolve()))
    const origin = `http://127.0.0.1:${appPort}`

    // The web app lives in apps/web; next is hoisted to the workspace root node_modules.
    child = spawn(process.execPath, [fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url)), "start", "-p", String(appPort), "-H", "127.0.0.1"], {
      cwd: fileURLToPath(new URL("../apps/web", import.meta.url)), windowsHide: true, stdio: "ignore",
      env: {
        ...process.env,
        MONGODB_DB_NAME: databaseName,
        MONGO_ENABLE_TRANSACTIONS: "false",
        BETTER_AUTH_SECRET: "integration-test-secret-only-0123456789abcdef",
        BETTER_AUTH_URL: origin,
        PROJECT_READS_TRUST_PROXY_HEADER: "x-test-client-ip",
        GOOGLE_CLIENT_ID: "",
        GOOGLE_CLIENT_SECRET: "",
        RESEND_API_KEY: "re_test_mock_only",
        RESEND_BASE_URL: `http://127.0.0.1:${mockPort}`,
        EMAIL_FROM: "Test <test@example.invalid>",
        LEGAL_ADMIN_EMAILS: email,
        LEGAL_CONTACT_EMAIL: "privacy@example.invalid",
        RESEND_DEBUG: "false",
        R2_ACCOUNT_ID: "00000000000000000000000000000000",
        R2_ACCESS_KEY_ID: "test-only",
        R2_SECRET_ACCESS_KEY: "test-only",
        R2_BUCKET_NAME: "test-only-bucket",
      },
    })
    let ready = false
    for (let attempt = 0; attempt < 100 && !ready; attempt++) {
      if (child.exitCode !== null) throw new Error("Test Next server exited before becoming ready")
      try { ready = (await fetch(`${origin}/login`)).ok } catch { /* Wait for the local server. */ }
      if (!ready) await delay(200)
    }
    assert.ok(ready, "local Next server must start")
    assert.equal((await fetch(`${origin}/api/dev/autofill`)).status, 404, "development defaults must not be exposed in production")
    assert.equal((await fetch(`${origin}/api/dev/moderator`)).status, 404, "development moderator status must not be exposed in production")
    assert.equal((await fetch(`${origin}/api/dev/moderator`, { method: "POST" })).status, 404, "development moderator grants must not be exposed in production")
    assert.equal((await fetch(`${origin}/api/dev/autofill/image/example.png`)).status, 404, "development fixtures must not be exposed in production")
    assert.doesNotMatch(await (await fetch(`${origin}/login`)).text(), /data-dev-autofill/, "the development toolbar must not render in production")
    const guestMe = await fetch(`${origin}/api/me`)
    assert.equal(guestMe.status, 401)
    const guestProject = await fetch(`${origin}/api/projects`, { method: "POST", headers: { origin }, body: new FormData() })
    assert.equal(guestProject.status, 401)
    assert.equal((await fetch(`${origin}/api/projects/search?q=test`)).status, 401, "reference search requires authentication")
    const guestHome = await fetch(`${origin}/home`)
    assert.equal(guestHome.status, 200)
    const guestHomeHtml = await guestHome.text()
    assert.match(guestHomeHtml, /href="\/login"[^>]*>Log in/)
    assert.match(guestHomeHtml, /href="\/signup"[^>]*>Get Started/)
    assert.match(guestHomeHtml, /Topics/)
    assert.match(guestHomeHtml, /Loading topics/, "topics load after the listing query resolves")
    assert.match(guestHomeHtml, /aria-label="Search projects"/)
    assert.match(guestHomeHtml, /href="\/terms"/)
    assert.match(guestHomeHtml, /href="\/privacy"/)
    assert.match(guestHomeHtml, /href="\/contact"/)
    const termsPage = await fetch(`${origin}/terms`)
    assert.equal(termsPage.status, 200, "terms are public")
    const termsHtml = await termsPage.text()
    assert.match(termsHtml, /Terms &amp; Conditions|Terms & Conditions/)
    assert.match(termsHtml, /Acceptance of Terms/)
    assert.match(termsHtml, /Project Submission Terms/)
    const privacyPage = await fetch(`${origin}/privacy`)
    assert.equal(privacyPage.status, 200, "privacy policy is public")
    assert.match(await privacyPage.text(), /Information Collected/)
    const loginHtml = await (await fetch(`${origin}/login`)).text()
    assert.match(loginHtml, />Terms of Service</)
    assert.match(loginHtml, />Privacy Policy</)
    assert.match(loginHtml, /text-\[#155DFC\]/)
    assert.match(loginHtml, /underline/)
    const signupHtml = await (await fetch(`${origin}/signup`)).text()
    assert.match(signupHtml, />Terms of Service</)
    assert.match(signupHtml, />Privacy Policy</)
    assert.match(signupHtml, /I accept Unarchive/)
    assert.match(signupHtml, /id="signup-terms"/)
    const guestPublish = await fetch(`${origin}/publish`, { redirect: "manual" })
    if (guestPublish.status === 200) {
      assert.match(await guestPublish.text(), /<meta[^>]*http-equiv="refresh"[^>]*url=\/login/)
    } else {
      assert.equal(guestPublish.status, 307)
      assert.match(guestPublish.headers.get("location"), /\/login/)
    }
    const post = (path, body) => fetch(`${origin}/api/auth${path}`, {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    const signup = await post("/sign-up/email", { name: "Test User", email, password: "Only-for-this-test-7319!" })
    assert.equal(signup.status, 200)
    assert.equal(signup.headers.getSetCookie().some((cookie) => /session_token/i.test(cookie)), false)
    for (let attempt = 0; attempt < 100 && !messages.length; attempt++) await delay(100)
    assert.equal(messages.length, 1, "signup must schedule exactly one verification email")
    await mongo.db(databaseName).collection("verificationResendCooldown").updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } })
    const retry = await post("/sign-up/email", { name: "Test User", email, password: "Only-for-this-test-7319!" })
    assert.equal(retry.status, 200)
    for (let attempt = 0; attempt < 100 && messages.length < 2; attempt++) await delay(100)
    assert.equal(messages.length, 2, "repeated unverified signup after cooldown must send a fresh email")
    const code = String(messages[1].text).match(/\b\d{6}\b/)?.[0]
    assert.ok(code, "mock email contains a six-digit OTP")
    const verification = await post("/email-otp/verify-email", { email, otp: code })
    assert.equal(verification.status, 200)
    const sessionCookie = verification.headers.getSetCookie().find((cookie) => /session_token/i.test(cookie))
    assert.ok(sessionCookie && /httponly/i.test(sessionCookie))
    const session = await fetch(`${origin}/api/auth/get-session`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(session.status, 200)
    const sessionData = await session.json()
    assert.equal(sessionData.user.email, email)
    const me = await fetch(`${origin}/api/me`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(me.status, 200)
    assert.equal((await me.json()).user.email, email)
    const home = await fetch(`${origin}/home`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(home.status, 200)
    const signedInHome = await home.text()
    assert.match(signedInHome, /Publish/)
    assert.match(signedInHome, /aria-label="Inbox"/)
    assert.match(signedInHome, /aria-label="Saved projects"/)
    const publish = await fetch(`${origin}/publish`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(publish.status, 200)
    const publishHtml = await publish.text()
    assert.match(publishHtml, /Share Your Work/)
    assert.doesNotMatch(publishHtml, /I accept Unarchive/)
    const profile = await fetch(`${origin}/profile`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(profile.status, 200)
    assert.match(await profile.text(), /Test User/)
    const project = { title: "Integration test project", description: "Test description", abstract: "Test abstract", institution: "Test university", completionYear: "2024", dateStarted: "2023-02", dateEnded: "2024-11", topics: ["AI & Data Science", "Health & Medicine"], links: ["https://example.com"], contributors: ["Test User"], consents: { permission: true, contributorsPermission: true, detailsAccurate: true, universityIp: true }, ownerId: "spoofed-owner" }
    const projectForm = (data, demo) => {
      const form = new FormData()
      form.set("project", JSON.stringify(data))
      if (demo) form.append("demos", demo, "demo.png")
      return form
    }
    const publishProject = (data, options = {}) => fetch(`${origin}/api/projects`, {
      method: "POST", headers: { origin: options.origin ?? origin, cookie: sessionCookie.split(";")[0], ...(options.key ? { "Idempotency-Key": options.key } : {}) }, body: projectForm(data, options.demo),
    })
    const badOrigin = await publishProject(project, { origin: "https://evil.example" })
    assert.equal(badOrigin.status, 403, "cross-origin submissions must be rejected")
    const invalid = await publishProject({ ...project, title: " " })
    assert.equal(invalid.status, 400, "project title is required")
    assert.equal((await publishProject({ ...project, consents: { ...project.consents, universityIp: false } })).status, 400, "university IP consent is required")
    assert.equal((await publishProject({ ...project, consents: { permission: true, contributorsPermission: true, detailsAccurate: true } })).status, 400, "missing university IP consent must be rejected")
    const badConsent = await publishProject({ ...project, consents: { ...project.consents, contributorsPermission: false } })
    assert.equal(badConsent.status, 400, "all consents are required")
    assert.equal((await publishProject({ ...project, consents: { ...project.consents, detailsAccurate: false } })).status, 400, "accuracy confirmation is required")
    assert.equal((await publishProject({ ...project, consents: { permission: true, contributorsPermission: true, universityIp: true } })).status, 400, "missing accuracy confirmation must be rejected")
    await mongo.db(databaseName).collection("projectPublishRateLimit").deleteMany({})
    const badLink = await publishProject({ ...project, links: ["javascript:alert(1)"] })
    assert.equal(badLink.status, 400, "unsafe project links must be rejected")
    assert.equal((await publishProject({ ...project, topics: ["Unknown topic"] })).status, 400, "unknown topics must be rejected")
    assert.equal((await publishProject({ ...project, dateStarted: "2023-13" })).status, 400, "invalid project months must be rejected")
    assert.equal((await publishProject({ ...project, dateEnded: "2022-12" })).status, 400, "end month cannot be before start month")
    await mongo.db(databaseName).collection("projectPublishRateLimit").deleteMany({})
    assert.equal((await publishProject({ ...project, referenceProjectIds: ["invalid"] })).status, 400, "malformed references must be rejected")
    assert.equal((await publishProject({ ...project, referenceProjectIds: ["000000000000000000000001"] })).status, 400, "references must identify an existing project")
    await mongo.db(databaseName).collection("projectPublishRateLimit").deleteMany({})
    const fakeImage = await publishProject(project, { demo: new Blob(["not an image"], { type: "image/png" }) })
    assert.equal(fakeImage.status, 400, "invalid images must be rejected without contacting object storage")
    assert.equal(await mongo.db(databaseName).collection("projects").countDocuments(), 0)
    await mongo.db(databaseName).collection("userPolicyAcceptances").deleteMany({})
    assert.equal((await publishProject({ ...project, title: "Blocked without terms" })).status, 403, "publishing requires current Terms acceptance")
    const acceptTerms = await fetch(`${origin}/api/legal/accept`, { method: "POST", headers: { origin, cookie: sessionCookie.split(";")[0] } })
    assert.equal(acceptTerms.status, 200, "signed-in users can accept the current Terms")
    await mongo.db(databaseName).collection("projectPublishRateLimit").deleteMany({})
    const created = await publishProject(project)
    assert.equal(created.status, 201, "a valid project should be submitted for moderation")
    const result = await created.json()
    assert.equal(result.success, true)
    assert.equal(result.data.status, "pending")
    const submission = await mongo.db(databaseName).collection("projectSubmissions").findOne({ _id: new ObjectId(result.data.id) })
    assert.ok(submission)
    assert.equal(submission.status, "pending")
    assert.equal(submission.ownerId, sessionData.user.id, "the submission owner must come from the session")
    assert.equal(submission.snapshot.projectType, "thesis")
    assert.equal(submission.snapshot.title, project.title)
    assert.equal(submission.snapshot.abstract, "Test abstract")
    assert.deepEqual(submission.snapshot.topics, ["AI & Data Science", "Health & Medicine"])
    assert.equal(submission.snapshot.dateStarted, "2023-02")
    assert.equal(submission.snapshot.dateEnded, "2024-11")
    assert.equal(submission.consents.detailsAccurate, true)
    assert.equal(submission.consents.universityIp, true)
    assert.equal(await mongo.db(databaseName).collection("projects").countDocuments({ title: project.title }), 0, "pending submissions stay out of the public catalog")
    assert.equal((await fetch(`${origin}/api/projects/search?q=${"a".repeat(101)}`, { headers: { cookie: sessionCookie.split(";")[0] } })).status, 400)
    const key = randomUUID()
    const publicProjectId = new ObjectId()
    const capturedAt = new Date("2024-11-01T00:00:00.000Z")
    const publicSnapshot = { title: project.title, description: project.description, abstract: project.abstract, institution: project.institution, dateStarted: project.dateStarted, dateEnded: project.dateEnded, projectType: "thesis", topics: project.topics, contributors: project.contributors, links: project.links, referenceProjectIds: [], demos: [] }
    await mongo.db(databaseName).collection("projects").insertOne({ _id: publicProjectId, ownerId: sessionData.user.id, ...publicSnapshot, currentVersion: 1, createdAt: capturedAt, updatedAt: capturedAt })
    await mongo.db(databaseName).collection("projectVersions").insertOne({ projectId: publicProjectId, version: 1, kind: "published", capturedAt, snapshot: publicSnapshot })
    const reportedProjectId = new ObjectId()
    await mongo.db(databaseName).collection("projects").insertMany(["Browse catalog one", "Browse catalog two", "Browse catalog three"].map((title, index) => ({ _id: index === 0 ? reportedProjectId : new ObjectId(), ownerId: sessionData.user.id, title, description: "Public fixture", projectType: "thesis", createdAt: new Date(capturedAt.getTime() - (index + 1) * 86_400_000), updatedAt: capturedAt })))
    const retriedProject = { ...project, title: "Retry-safe project", referenceProjectIds: [publicProjectId.toHexString(), publicProjectId.toHexString().toUpperCase()] }
    const firstAttempt = await publishProject(retriedProject, { key })
    assert.equal(firstAttempt.status, 201)
    const firstId = (await firstAttempt.json()).data.id
    const savedReference = await mongo.db(databaseName).collection("projectSubmissions").findOne({ _id: new ObjectId(firstId) })
    assert.equal(savedReference.status, "pending")
    assert.deepEqual(savedReference.snapshot.referenceProjectIds, [publicProjectId.toHexString()], "references are deduplicated and saved on the pending submission")
    assert.equal(await mongo.db(databaseName).collection("projects").countDocuments({ title: "Retry-safe project" }), 0)
    const replay = await publishProject(retriedProject, { key })
    assert.equal(replay.status, 201)
    assert.equal((await replay.json()).data.id, firstId, "replay returns the original submission")
    const conflict = await publishProject({ ...retriedProject, title: "Changed project" }, { key })
    assert.equal(conflict.status, 409, "a key cannot be reused for changed content")
    const concurrentKey = randomUUID()
    const concurrentProject = { ...project, title: "Concurrent project" }
    const concurrent = await Promise.all([publishProject(concurrentProject, { key: concurrentKey }), publishProject(concurrentProject, { key: concurrentKey })])
    assert.deepEqual(concurrent.map((response) => response.status), [201, 201])
    const concurrentIds = await Promise.all(concurrent.map(async (response) => (await response.json()).data.id))
    assert.equal(concurrentIds[0], concurrentIds[1])
    assert.equal(await mongo.db(databaseName).collection("projectSubmissions").countDocuments({ "snapshot.title": concurrentProject.title }), 1)
    assert.equal(await mongo.db(databaseName).collection("projects").countDocuments({ title: concurrentProject.title }), 0)
    await mongo.db(databaseName).collection("projectPublishRateLimit").deleteMany({})
    assert.equal((await publishProject({ ...project, title: "Guest pagination project" })).status, 201)
    assert.equal(await mongo.db(databaseName).collection("projects").countDocuments({ title: "Guest pagination project" }), 0, "autofill and test publishes stay pending")
    const guestFirstPage = await (await fetch(`${origin}/api/projects?page=1&size=3`)).json()
    const guestSecondPage = await (await fetch(`${origin}/api/projects?page=2&size=3`)).json()
    assert.equal(guestFirstPage.data.projects.length, 3)
    assert.equal(guestSecondPage.data.page, 2, "guests can browse beyond the first page")
    assert.ok(guestSecondPage.data.projects.length > 0)
    assert.ok(guestSecondPage.data.projects.every((item) => !guestFirstPage.data.projects.some((first) => first.id === item.id)))
    const browse = await fetch(`${origin}/api/projects?size=12`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(browse.status, 200)
    assert.ok((await browse.json()).data.projects.some((item) => item.title === "Integration test project"))
    const searchResults = await fetch(`${origin}/api/projects?q=Retry-safe&size=12`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(searchResults.status, 200)
    assert.ok(!((await searchResults.json()).data.projects.some((item) => item.title === "Retry-safe project")), "pending submissions are excluded from public search")
    const detail = await fetch(`${origin}/projects/${publicProjectId.toHexString()}`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(detail.status, 200)
    const detailHtml = await detail.text()
    assert.match(detailHtml, /Integration test project/)
    assert.match(detailHtml, /Test abstract/)
    assert.match(detailHtml, /AI &amp; Data Science/)
    assert.match(detailHtml, /Health &amp; Medicine/)
    assert.match(detailHtml, /February 2023/)
    assert.match(detailHtml, /November 2024/)
    // Project HTML is public and cached, the same for every visitor. The header, star, save and owner actions
    // are filled in on the client from /api/me and /api/projects/[id]/metrics.
    const readsAt = detailHtml.search(/aria-label="\d+ reads?"/)
    const starsAt = detailHtml.search(/aria-label="\d+ stars?"/)
    assert.ok(readsAt !== -1 && starsAt !== -1 && readsAt < starsAt, "reads, then stars")
    assert.doesNotMatch(detailHtml, /aria-label="\d+ views?"/, "the metric is called reads")
    assert.doesNotMatch(detailHtml, /Submit a Proposal|Edit project/, "owner and proposal actions are not part of the cached HTML")
    const ownerMetrics = await fetch(`${origin}/api/projects/${publicProjectId.toHexString()}/metrics`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(ownerMetrics.status, 200)
    assert.equal(ownerMetrics.headers.get("cache-control"), "no-store")
    assert.deepEqual((await ownerMetrics.json()).data, { reads: 0, stars: 0, starred: false, saved: false, isOwner: true, signedIn: true })
    const projectJson = await fetch(`${origin}/api/projects/${publicProjectId.toHexString()}`)
    assert.equal(projectJson.status, 200, "public project content is available to the client cache")
    const projectData = (await projectJson.json()).data
    assert.equal(projectData.title, "Integration test project")
    assert.deepEqual(projectData.counts, { reads: 0, stars: 0 })
    assert.equal(projectData.ownerId, undefined, "public project JSON must not expose ownership")
    const publicDetail = await fetch(`${origin}/projects/${publicProjectId.toHexString()}`, { redirect: "manual" })
    assert.equal(publicDetail.status, 200, "published projects are readable without signing in")
    const publicHtml = await publicDetail.text()
    assert.match(publicHtml, /Integration test project/)
    const publicReadsAt = publicHtml.search(/aria-label="0 reads"/)
    const publicStarsAt = publicHtml.search(/aria-label="0 stars"/)
    assert.ok(publicReadsAt !== -1 && publicStarsAt !== -1 && publicReadsAt < publicStarsAt, "guest details show reads, then stars")
    const guestMetrics = await fetch(`${origin}/api/projects/${publicProjectId.toHexString()}/metrics`)
    assert.equal(guestMetrics.status, 200)
    assert.deepEqual((await guestMetrics.json()).data, { reads: 0, stars: 0, starred: false, saved: false, isOwner: false, signedIn: false })
    assert.match(publicHtml, /Test abstract/)
    assert.match(publicHtml, /Copy citation/, "public project includes a citation card")
    assert.match(publicHtml, /Test university/, "public citation includes the institution")
    assert.match(publicHtml, /2024/, "academic completion year is available for citation")
    assert.doesNotMatch(publicHtml, /spoofed-owner/, "public project HTML must not expose internal ownership fields")
    const missingDetail = await fetch(`${origin}/projects/not-a-project`, { redirect: "manual" })
    assert.match(await missingDetail.text(), /404/, "an invalid project identifier renders the not-found page")
    const metricsUrl = `${origin}/api/projects/${publicProjectId.toHexString()}`
    const metricHeaders = { origin, cookie: sessionCookie.split(";")[0] }
    assert.equal(await mongo.db(databaseName).collection("projectViews").countDocuments(), 0, "server rendering must not count a read")
    assert.equal((await fetch(`${metricsUrl}/stars`, { method: "PUT", headers: { origin } })).status, 401)
    assert.equal((await fetch(`${metricsUrl}/stars`, { method: "PUT", headers: { ...metricHeaders, origin: "https://example.invalid" } })).status, 403)
    const starResponses = await Promise.all(Array.from({ length: 3 }, () => fetch(`${metricsUrl}/stars`, { method: "PUT", headers: metricHeaders })))
    assert.ok(starResponses.every((response) => response.status === 200))
    assert.equal(await mongo.db(databaseName).collection("projectStars").countDocuments(), 1, "concurrent stars are idempotent")
    const readRequest = (ip = "192.0.2.1", path = "reads") => fetch(`${metricsUrl}/${path}`, { method: "POST", headers: { ...metricHeaders, "x-test-client-ip": ip } })
    const reads = await Promise.all([readRequest(), readRequest()])
    assert.ok(reads.every((response) => response.status === 200))
    assert.equal(await mongo.db(databaseName).collection("projectViews").countDocuments(), 1, "repeated reads from the same IP count once per day")
    const legacyRead = await readRequest("192.0.2.1", "views")
    assert.equal(legacyRead.status, 200, "the pre-rename /views endpoint still records reads for one release")
    assert.deepEqual((await legacyRead.json()).data, { reads: 1, views: 1 })
    assert.equal(await mongo.db(databaseName).collection("projectViews").countDocuments(), 1)
    const markedMetrics = await fetch(`${metricsUrl}/metrics`, { headers: { cookie: sessionCookie.split(";")[0] } })
    const marked = (await markedMetrics.json()).data
    assert.equal(marked.reads, 1)
    assert.equal(marked.starred, true)
    const removedStar = await fetch(`${metricsUrl}/stars`, { method: "DELETE", headers: metricHeaders })
    assert.deepEqual((await removedStar.json()).data, { stars: 0, starred: false })
    assert.equal((await readRequest("invalid-ip")).status, 503)
    assert.equal((await readRequest("192.0.2.2")).status, 200)
    assert.equal(await mongo.db(databaseName).collection("projectViews").countDocuments(), 2, "another IP counts separately")
    const guestImage = await fetch(`${origin}/api/projects/${publicProjectId.toHexString()}/demos/0`)
    assert.equal(guestImage.status, 404, "public access to a missing demo returns 404")
    assert.equal((await fetch(`${origin}/api/projects/${publicProjectId.toHexString()}/demos/5`)).status, 404, "out-of-range demos remain unavailable")
    const onboarding = await fetch(`${origin}/get-to-know`, { headers: { cookie: sessionCookie.split(";")[0] }, redirect: "manual" })
    assert.equal(onboarding.status, 200)
    const html = await onboarding.text()
    assert.match(html, /Getting to know you/)
    const afterHeading = html.slice(html.indexOf("Getting to know you"))
    const cards = afterHeading.match(/aria-hidden="true">((?:<div\b[^>]*><\/div>)+)<\/div>/)?.[1]
    assert.ok(cards, "onboarding must render the empty cards")
    assert.equal((cards.match(/<div\b/g) ?? []).length, 5, "onboarding renders five empty cards")
    assert.match(afterHeading, /<a\b[^>]*href="\/home"[^>]*>Skip<\/a>/, "Skip opens home")
    await mongo.db(databaseName).collection("projectPublishRateLimit").deleteMany({})
    const editKey = randomUUID()
    const editBody = JSON.stringify({ expectedVersion: 1, project: { ...project, title: "Revised research title", dateEnded: "2025-06" } })
    const edit = (headers = {}, body = editBody) => fetch(metricsUrl, { method: "PUT", headers: { origin, "content-type": "application/json", "idempotency-key": editKey, ...headers }, body })
    assert.equal((await edit()).status, 401, "guests cannot edit")
    assert.equal((await edit({ cookie: sessionCookie.split(";")[0], origin: "https://evil.example" })).status, 403, "cross-origin edits are rejected")
    const editHeaders = { cookie: sessionCookie.split(";")[0] }
    const edited = await edit(editHeaders)
    assert.equal(edited.status, 200, "owner can save a new version")
    assert.equal((await edited.json()).data.version, 2)
    assert.equal((await (await edit(editHeaders)).json()).data.replayed, true, "a retry does not create another version")
    assert.equal((await edit({ ...editHeaders, "idempotency-key": randomUUID() })).status, 409, "stale versions cannot overwrite edits")
    const historical = await (await fetch(`${origin}/projects/${publicProjectId.toHexString()}/v/1`)).text()
    assert.match(historical, /Integration test project/)
    assert.match(historical, /2024/)
    assert.match(historical, /viewing an archived snapshot/)
    assert.doesNotMatch(historical, /Revised research title/)
    const latest = await (await fetch(`${origin}/projects/${publicProjectId.toHexString()}`)).text()
    assert.match(latest, /Revised research title/)
    assert.match(latest, /2025/)
    assert.doesNotMatch(latest, /viewing an archived snapshot/)
    assert.match(latest, new RegExp(`/projects/${publicProjectId.toHexString()}/v/2`), "citation links to the immutable version")
    const currentSnapshot = await (await fetch(`${origin}/projects/${publicProjectId.toHexString()}/v/2`)).text()
    assert.match(currentSnapshot, /Revised research title/)
    const legacy = await fetch(`${origin}/projects/${publicProjectId.toHexString()}/versions/1`, { redirect: "manual" })
    assert.equal(legacy.status, 308)
    assert.equal(new URL(legacy.headers.get("location") ?? "", origin).pathname, `/projects/${publicProjectId.toHexString()}/v/1`)
    const editPage = await fetch(`${origin}/projects/${publicProjectId.toHexString()}/edit`, { headers: editHeaders })
    assert.match(await editPage.text(), /Save new version/, "owner can open the edit form")
    const savedUrl = `${metricsUrl}/saved`
    assert.equal((await fetch(savedUrl)).status, 401, "saved state requires authentication")
    assert.equal((await fetch(`${origin}/api/saved-projects`)).status, 401, "saved lists require authentication")
    assert.equal((await fetch(savedUrl, { method: "PUT", headers: { origin } })).status, 401, "guests cannot save projects")
    assert.equal((await fetch(savedUrl, { method: "PUT", headers: { ...editHeaders, origin: "https://evil.example" } })).status, 403, "cross-origin saves are rejected")
    const saveHeaders = { origin, ...editHeaders }
    const save = () => fetch(savedUrl, { method: "PUT", headers: saveHeaders })
    assert.deepEqual((await (await save()).json()).data, { saved: true })
    assert.deepEqual((await (await save()).json()).data, { saved: true }, "saving twice is idempotent")
    assert.deepEqual((await (await fetch(savedUrl, { headers: editHeaders })).json()).data, { saved: true })
    const savedList = await (await fetch(`${origin}/api/saved-projects`, { headers: editHeaders })).json()
    assert.ok(savedList.data.projects.some((item) => item.id === publicProjectId.toHexString() && item.title === "Revised research title"))
    assert.deepEqual((await (await fetch(savedUrl, { method: "DELETE", headers: saveHeaders })).json()).data, { saved: false })
    assert.deepEqual((await (await fetch(savedUrl, { method: "DELETE", headers: saveHeaders })).json()).data, { saved: false }, "removing twice is idempotent")
    assert.deepEqual((await (await save()).json()).data, { saved: true })
    assert.equal((await fetch(`${origin}/api/reports`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ category: "privacy", details: "Please correct my listed name." }) })).status, 400, "guests must provide a contact email")
    const report = await fetch(`${origin}/api/reports`, { method: "POST", headers: { origin, "content-type": "application/json", cookie: sessionCookie.split(";")[0] }, body: JSON.stringify({ category: "copyright", details: "This copies our manuscript.", projectId: reportedProjectId.toHexString() }) })
    assert.equal(report.status, 201, "authenticated users can report content")
    const listedReports = await fetch(`${origin}/api/admin/reports`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(listedReports.status, 200, "configured legal admins can review reports")
    const reportId = (await listedReports.json()).data.reports[0].id
    const restricted = await fetch(`${origin}/api/admin/reports/${reportId}`, { method: "PATCH", headers: { origin, cookie: sessionCookie.split(";")[0], "content-type": "application/json" }, body: JSON.stringify({ status: "resolved", restrictProject: true, resolution: "restricted" }) })
    assert.equal(restricted.status, 200)
    assert.match(await (await fetch(`${origin}/projects/${reportedProjectId.toHexString()}`)).text(), /Project withdrawn/, "admins can restrict reported projects")
    assert.equal((await fetch(metricsUrl, { method: "DELETE", headers: { origin } })).status, 401)
    assert.equal((await fetch(metricsUrl, { method: "DELETE", headers: { origin, ...editHeaders } })).status, 200)
    const tombstone = await (await fetch(`${origin}/projects/${publicProjectId.toHexString()}/v/1`)).text()
    assert.match(tombstone, /Project withdrawn/)
    assert.doesNotMatch(tombstone, /Integration test project/)
    assert.equal((await fetch(`${metricsUrl}/versions`)).status, 410)
    const afterWithdrawal = await (await fetch(`${origin}/api/saved-projects`, { headers: editHeaders })).json()
    assert.ok(!afterWithdrawal.data.projects.some((item) => item.id === publicProjectId.toHexString()), "withdrawn projects do not appear in saved lists")
    const signout = await fetch(`${origin}/api/auth/sign-out`, {
      method: "POST",
      headers: { origin, cookie: sessionCookie.split(";")[0], "content-type": "application/json" },
      body: "{}",
    })
    assert.equal(signout.status, 200)
    assert.ok(signout.headers.getSetCookie().some((cookie) => /session_token/i.test(cookie) && /max-age=0/i.test(cookie)))
    const afterSignout = await fetch(`${origin}/api/me`, { headers: { cookie: sessionCookie.split(";")[0] } })
    assert.equal(afterSignout.status, 401, "a signed-out session cookie must not authenticate")
  } finally {
    if (child && child.exitCode === null) {
      child.kill()
      await Promise.race([new Promise((resolve) => child.once("exit", resolve)), delay(3000)])
    }
    if (server?.listening) await new Promise((resolve) => server.close(resolve))
    if (mongo.topology?.isConnected()) await mongo.db(databaseName).dropDatabase()
    await mongo.close()
  }
})
