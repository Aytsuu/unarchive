# Releasing Unarchive

Pull requests to `main` run a lightweight change detector. When every changed file is Markdown, the five CI jobs are skipped; mixed or non-Markdown changes run the full suite. A failed detector also runs the full suite. Pushing a `vX.Y.Z` tag on a commit that is on `main` re-runs CI,
waits for approval of the `production` environment, deploys **web** and **moderator** to Vercel
production, and creates a GitHub release.

```
feature branch → PR to main (CI must pass) → merge → git tag v0.1.0 origin/main → git push origin v0.1.0
                                                         → CI again → approve "production" → Vercel prod → GitHub release
```

| File | What it does |
|---|---|
| `.github/workflows/ci.yml` | `pull_request` to `main`: detect Markdown-only changes and skip the expensive jobs for those PRs. Otherwise (and on `workflow_call`), run lint, typecheck (web + moderator), unit tests, integration tests on a MongoDB 8 replica set, and production builds of both apps. |
| `.github/workflows/release.yml` | Tag `v*.*.*`: checks the tag is on `main` (`git merge-base --is-ancestor`), calls `ci.yml`, deploys each app with `vercel deploy --prod --yes`, building remotely with the project's production environment after approval of the GitHub `production` environment, then `gh release create --generate-notes`. |
| `.github/scripts/start-mongo.sh` | Starts `mongo:8.0` as a single-node replica set `rs0` for CI. |
| `apps/web/vercel.json`, `apps/moderator/vercel.json` | Install the complete workspace from the repository root, including build dependencies. `git.deploymentEnabled: false` disables Git-triggered deployments. |
| `apps/web/proxy.ts`, `apps/web/lib/early-access.ts` | Early-access gate (below). |

Local equivalents: `npm run lint`, `npm run typecheck`, `npm run test:unit`, and
`npm run test:integration` (needs `MONGODB_URI` pointing at a replica set, plus a prior
`npm run build -w @unarchive/web` for `auth-next.integration.mjs`).

## Early-access mode

`EARLY_ACCESS_MODE` decides whether the site is open. It **fails closed**: in production the gate is
on unless the value is exactly `off`. In development it is off unless set to `on`.

While it is on:
- Public: `/`, `/privacy` and `/terms`, plus the files they load: `/_next/*`, `/assets/*`, `/favicon.ico`, icons, `/robots.txt`, `/sitemap.xml`, other files from `public/`, and the Vercel Analytics and Speed Insights beacons (`/_vercel/insights/*`, `/_vercel/speed-insights/*`).
- Everything else answers **404** with `X-Robots-Tag: noindex, nofollow`: every other page (the app's 404 page) and every API (`{"error":"Not found"}`). That includes `/login`, `/signup` and `/api/auth/**`, so nobody can sign in or sign up.
- `robots.txt` allows only `/`, `/privacy`, `/terms` and assets.
- The landing header shows "We're still preparing Unarchive. Opening soon." ("Opening soon" on small screens) instead of Log in / Get Started. The hero buttons, topic tiles and footer links stay, and lead to the 404.

The proxy reads the variable on every request. The landing header is rendered at build time, so
**changing `EARLY_ACCESS_MODE` needs a redeploy**: change it in Vercel, then push a new tag (or redeploy the last production deployment from the dashboard).

> **Moderator app while early access is on:** the moderator app has no sign-in of its own. It sends
> signed-out visitors to the web app's `/login` and proxies `/api/auth/*` and `/api/notifications*`
> to the web app. With the gate on, those all return 404, so **nobody can sign in to the moderator
> app until `EARLY_ACCESS_MODE=off` on the web project**. It deploys and stays protected (every page
> calls `requireModerator()`), but it is unusable for now.

## Analytics

`@vercel/analytics` (Web Analytics) and `@vercel/speed-insights` are mounted in both root layouts
(`components/vercel-insights.tsx`). They only send data from Vercel deployments (never from
`localhost` or `next dev`). Pages marked `noindex`, including the early-access 404, are skipped through `beforeSend`.

They must be **enabled per project** in the Vercel dashboard (Project → Analytics → Enable, and
Project → Speed Insights → Enable), for both the web and moderator projects. Hobby limits:
- **Web Analytics:** 50,000 events/month shared by all projects in the team, a 1-month reporting window, and no custom events. When the limit is reached, collection pauses after a 3-day grace period until the next cycle. Hobby can't buy more.
- **Speed Insights (free tier):** 10,000 events over a rolling 30 days shared across the team, Real Experience Score only. Collection pauses for at least 14 days when exceeded. Lower `sampleRate` if needed.
- The Hobby plan is for personal, non-commercial use. Move to Pro if Unarchive becomes commercial.

## One-time setup (Paolo)

Current state (read from Vercel on 2026-12-01, 1:20 AM PHT): team **aytsuu's projects** (`aytsuus-projects`,
`team_qePs9pVF9KVdDOyEMQNDgnup`), plan **Hobby**. Besides `e-secai` (linked to `Aytsuu/esecai`, not
touched), the two Unarchive projects exist:

| | web | moderator |
|---|---|---|
| Name | `unarchive` | `unarchive-moderator` |
| Project ID | `prj_OyjUIduxTyAoQtYvlhwmnqxGDzjx` | `prj_wOlBoOKVH7M15g7LiFo4zgXsYAzp` |
| Framework / Node | Next.js / 22.x | Next.js / 22.x |
| Root Directory | `apps/web` | `apps/moderator` |
| Git repository | not connected | not connected |
| Deployment Protection | Vercel Authentication on everything except custom domains (default) | same |
| Domains / deployments | none yet | none yet |
| App-specific env vars | `EARLY_ACCESS_MODE` (`on`) | (none; the stray `EARLY_ACCESS_MODE` was deleted) |

Confirm in the dashboard before deploying: **Include files outside the root
directory** must be **On** for both (Settings → Build and Deployment → Root Directory).

With this (Standard) protection, per-deployment URLs ask for a Vercel login; the production domains
listed under Settings → Domains stay public. After the first deploy, open the production domain in
a private window to confirm the landing page is reachable before sharing it.

### 1. Code on `main`
`main` must contain this work: merge `Aytsuu/feat/polishing` (and `dev`) through a pull request. Before CI can be green:
- **Lint:** the 7 `react-hooks` lint errors are fixed in `feat/polishing` (web lint: 0 errors).
- **Integration:** update the `/home` guest-header assertion in `tests/auth-next.integration.mjs` (it expects a server-rendered "Log in" link; the header now renders after the client session check).

### 2. MongoDB Atlas
Done through the **MongoDB Atlas Vercel Marketplace integration** (Free plan) on 2026-12-01:
- Atlas org "Vercel: aytsuu's projects", project `unarchive`, cluster `unarchive`: **M0 (free)**, AWS **ap-southeast-1 (Singapore)**, 3-node replica set, MongoDB 8.0.
- Network access: `0.0.0.0/0` only, added by the integration (Vercel uses dynamic IPs). The password and TLS are the only protection, so keep the user's password with Vercel only.
- Database user `Vercel-Admin-unarchive`, managed by the integration (it can rotate the password). It has `readWriteAnyDatabase`; narrow it to readWrite on `unarchive` in Atlas → Database Access if you want least privilege, and recheck after a rotation.
- `MONGODB_URI` was added to both Vercel projects (Production and Preview) by the integration.

### Initialize the production database
`scripts/init-prod-db.mjs` prepares a new database. It is idempotent and non-destructive: it only
creates collections and indexes, and never drops, deletes, updates documents or changes an existing
validator. It covers:
- `projects` and `projectProposals`: created with their validators, plus their indexes (`initializeProjectsCollection` and `initializeProjectProposalsCollection` from `scripts/init-projects.mjs`). Run it **before the first publish**: if the app inserts first, MongoDB creates the collection without a validator.
- `projectSubmissions` index `{ status: 1, submittedAt: 1 }` for the moderator queue (the app never creates it).

Every other collection (auth, versions, notifications, saved projects, metrics, legal, rate limits,
webhooks, API keys) creates its own indexes on first use.

`MONGODB_URI` is a **Sensitive** variable, so `vercel env pull` returns it empty. Get the connection
string from Vercel → Storage → the MongoDB Atlas resource (its `.env.local` / quickstart tab), and put
it in a temporary file **outside the repository**, for example
`C:\Users\patty\orca\workspaces\unarchive\dbops\prod.env`:
```
MONGODB_URI=<connection string>
MONGODB_DB_NAME=unarchive
```
Then, from the repository root:
```
node --env-file=../dbops/prod.env scripts/init-prod-db.mjs --dry-run       # read-only: prints host, database and the planned steps
node --env-file=../dbops/prod.env scripts/init-prod-db.mjs --confirm-prod  # applies them
```
Without `--dry-run` or `--confirm-prod` it refuses to run, and unknown flags are rejected. It prints
only the host and database name, never the connection string. Running it again prints "Nothing to
do". Delete the temporary env file afterwards. Never run `seed-*`, `reset-*`, `init:projects` or
`dbops` scripts against production (those refuse non-local targets anyway).

### 3. Vercel projects (team `aytsuus-projects`)
Done (see the table above). For reference, the intended settings, **without connecting the Git repository**:

| Setting | web | moderator |
|---|---|---|
| Name | `unarchive` (suggested) | `unarchive-moderator` |
| Framework | Next.js | Next.js |
| Root Directory | `apps/web` | `apps/moderator` |
| Include files outside the root directory | **On** (needed for `packages/*`) | **On** |
| Node.js version | 22.x | 22.x |
| Build / Install command | `next build` / `cd ../.. && npm ci --include=dev` (from `vercel.json`) | same |

Then enable **Analytics** and **Speed Insights** on both projects, and add domains (for example
`unarchive.<domain>` and `moderation.<domain>`, or the default `*.vercel.app` names to start).

### 4. Environment variables (Production)
Set these in each project's Settings → Environment Variables → Production. Never copy `.env.local`
(it has dev values and stray keys).

| Variable | web | moderator | Notes |
|---|---|---|---|
| `EARLY_ACCESS_MODE` | `on` (set) | n/a | Gate on. Use `off` to open the site (redeploy). Production fails closed: anything but `off` keeps the gate on. |
| `MONGODB_URI` | set | set | Atlas connection string, from the Marketplace integration (Production and Preview) |
| `MONGODB_DB_NAME` | `unarchive` (set) | `unarchive` (set) | Production and Preview |
| `MONGO_ENABLE_TRANSACTIONS` | `true` (set) | `true` (set) | Production and Preview |
| `BETTER_AUTH_SECRET` | set | set (same value) | generated with `openssl rand -base64 32`, Sensitive; not stored anywhere else |
| `BETTER_AUTH_URL` | `https://unarchivespace.vercel.app` (set) | `https://unarchivespace.vercel.app` (set) | |
| `WEB_APP_URL` | n/a | `https://unarchivespace.vercel.app` (set) | moderator rewrites and sign-in redirect |
| `MODERATOR_APP_URL` | `https://unarchive-moderator.vercel.app` (set) | `https://unarchive-moderator.vercel.app` (set) | return URL after sign-in |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | set (secret: Sensitive, Production only) | n/a | add `https://unarchivespace.vercel.app/api/auth/callback/google` as a redirect URI in Google Cloud |
| `RESEND_API_KEY`, `EMAIL_FROM` | `RESEND_API_KEY` set (Sensitive, Production only); `EMAIL_FROM=Unarchive <no-reply@paoloaraneta.dev>` set | n/a | **`paoloaraneta.dev` must be verified in Resend** (Domains → add the DNS records) or sends fail |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | all set (`R2_BUCKET_NAME=unarchive-prod-storage`; keys Sensitive, Production only) | n/a | the separate production bucket, with its own API token scoped to it |
| `PROJECT_READS_TRUST_PROXY_HEADER` | `x-real-ip` (set) | `x-real-ip` (set) | Vercel sets the header per request |
| `LEGAL_CONTACT_EMAIL`, `LEGAL_ADMIN_EMAILS` | both `paoloaraneta008@gmail.com` (set) | n/a | `LEGAL_ADMIN_EMAILS` is comma-separated; it grants `/admin/reports` |

Not used in production: `DEV_TRUSTED_ORIGINS`, `PUBLISH_WEBHOOK_URL` and `PUBLISH_WEBHOOK_SECRET`
(dev-only), and `MONGO_INITDB_*` and `MONGODB_PORT` (local Docker). The notification and publish-webhook
workers (`npm run notifications:work`, `webhooks:publish`) have no runner on Vercel yet.

### 5. Token and GitHub secrets
1. Vercel → Account Settings → Tokens → create a token scoped to `aytsuus-projects`.
2. GitHub repo → Settings → Secrets and variables → Actions → **New repository secret**:
   - `VERCEL_TOKEN`: the token
   - `VERCEL_ORG_ID`: `team_qePs9pVF9KVdDOyEMQNDgnup`
   - `VERCEL_PROJECT_ID_WEB`: `prj_OyjUIduxTyAoQtYvlhwmnqxGDzjx` (`unarchive`)
   - `VERCEL_PROJECT_ID_MODERATOR`: `prj_wOlBoOKVH7M15g7LiFo4zgXsYAzp` (`unarchive-moderator`)
   Optionally store them as `production` environment secrets instead, so only approved deploy jobs can read them.

### 6. GitHub environment (manual approval)
Settings → Environments → **New environment** `production` → **Required reviewers**: add yourself.
Optionally restrict "Deployment branches and tags" to tags matching `v*`. Every release then pauses at
the deploy jobs until you approve them (one approval covers both apps in the review dialog).

### 7. Branch and tag rules
Settings → Rules → Rulesets:
- **`main` branch ruleset**: require a pull request before merging (0 approvals if you work alone); require status checks `lint`, `typecheck`, `unit`, `build` and `integration` (they appear after the first CI run); require branches to be up to date; block force pushes and deletions.
- **Tag ruleset** for `v*`: restrict creations, updates and deletions to admins (bypass list: you). Then only you can cut a release.

### 8. First release
```
git checkout main && git pull
git tag v0.1.0
git push origin v0.1.0
```
Watch Actions → Release: verify → CI → approve `production` → both deploys → GitHub release.
Then check `https://<web domain>/` (landing with the notice), `/home` (404), `/robots.txt`, and
that the moderator domain redirects to the web `/login` (404 while early access is on).

### Rollback
`vercel rollback` (on Hobby, only to the previous production deployment), or fix forward with a new tag.
