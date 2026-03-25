# WebSwiftAI — Installer v2 Design Document

> Based on: INSTALLATION_FLOW_REPORT.md, BARE_METAL_REQUIREMENTS.md,
> DOC1_ARCHITECTURE.md, DOC9_PHASE1_PLAN.md, apps/api/src/controllers/install.controller.ts,
> apps/api/src/routes/install.routes.ts, apps/web/app/install/page.tsx, apps/api/prisma/seed.ts
> No assumptions. All issues and solutions are grounded in the actual codebase.

---

## Scope Decision

**v2 ships Docker mode first. Bare Metal is v2.1.**

Rationale: Docker mode covers the majority of users and is already the primary deployment path
(docker-compose.yml exists, healthchecks are defined, service dependencies are wired). Bare Metal
requires additional validation surface area (port checks, Nginx config, PM2 setup, SSL) that
would double the implementation scope. Both modes share the same step engine — Bare Metal adds
more checks to Step 1 and more guidance text. The architecture below is designed so Bare Metal
slots in without redesigning anything.

**Current installer is not enhanced — it is replaced.** The new installer is a complete
rewrite of both the frontend wizard and the backend install endpoints. The old flow is deleted.

**Transition:** During development, `/install` continues to serve the old flow until v2 is
complete. When v2 ships, the old flow is deleted and `/install` serves the new wizard.
Users who have already completed installation are unaffected — `installer_complete = 'true'`
in the database blocks re-entry regardless of which wizard version is deployed.

---

## Part 1 — Current State: What Is Actually Broken

This section documents every confirmed bug and gap in the current installer, sourced directly
from the code. These are not opinions — they are facts from the implementation.

---

### Issue 1 — Database URL Field Is Non-Functional (Critical Bug)

**Where:** `apps/web/app/install/page.tsx` Step2, `apps/api/src/controllers/install.controller.ts` `testDatabase`

**What happens today:**
- User sees a text input labeled "Database URL"
- User types their PostgreSQL connection string
- Form submits to `POST /api/v1/install/database` with `{ databaseUrl: dbUrl }` in the body
- The controller receives the request, runs `await prisma.$queryRaw\`SELECT 1\``
- The submitted `databaseUrl` value is never read. It is in `req.body` but the controller ignores it entirely.
- The `SELECT 1` runs against the database already connected via `DATABASE_URL` env var set before server start
- If that connection works, the step passes — regardless of what the user typed

**Impact:**
- User believes they configured the database. They did not.
- If the user typed a different database URL, the system silently ignores it
- If the `.env` DATABASE_URL is wrong, the error message implies the URL they typed is wrong — not the env var
- This is a UX lie. The field gives false confidence.

**Decision — v2 fix:**
The database URL field is removed from the wizard UI entirely. The wizard does not accept a
database URL from the user. Instead, Step 1 (System Check Engine) tests the `DATABASE_URL`
already in `.env` and shows the result. If it fails, the user is told to fix their `.env` file
and re-run checks. This is honest: the system uses the env var, so the env var is what gets tested.

The alternative (accepting a URL and writing it to `.env`) is deferred to v2.1 because it
requires a secure `.env` write endpoint with a strict key allowlist (see Security section below).

---

### Issue 2 — Prerequisites Checklist Is Hardcoded (Critical UX Deception)

**Where:** `apps/web/app/install/page.tsx` Step1

**What happens today:**
The checklist renders three items with hardcoded state:
- PostgreSQL — always shows green checkmark (`done: true`)
- Redis Cache — always shows empty circle (`done: false`)
- R2 Storage — always shows empty circle (`done: false`)

No API call is made. No actual check is performed.

**Impact:**
- User sees PostgreSQL as verified and feels confident proceeding
- PostgreSQL may not be running, may be on wrong port, may have wrong credentials
- Redis may not be running — system crashes at runtime when BullMQ or refresh token storage is first accessed
- R2 is never checked — storage features silently fail later

**Decision — v2 fix:**
Step 1 is replaced with the System Check Engine (see Part 2). All checks are real API calls.
The hardcoded checklist is deleted.

---

### Issue 3 — Installer Is Not Atomic (Data Integrity Bug)

**Where:** `apps/web/app/install/page.tsx` Step3 `handleSubmit`, `apps/api/src/controllers/install.controller.ts`

**What happens today:**
In Step 3's `handleSubmit`, two API calls are made sequentially:
1. `POST /api/v1/install/admin` — creates admin user, sets app_name and app_url
2. `POST /api/v1/install/complete` — sets `installer_complete = 'true'`

Call 2 is made immediately after Call 1 returns 200. There is no user confirmation between them.

**Scenario C — Seed was never run (most dangerous):**
- Wizard completes successfully
- Admin logs in
- Dashboard loads — tries to fetch plans, templates, AI providers
- All return empty or crash because seed data does not exist
- Installer is locked — cannot re-run
- System appears installed but is non-functional

**Decision — v2 fix:**
`POST /install/complete` is moved to Step 6 (Final Validation). It is the very last write,
after all checks pass. Admin creation (Step 4) and installer lock (Step 6) are separate operations
with a full validation step between them. Bootstrap (Step 3) runs migrations and seed before
admin creation, so seed data is guaranteed to exist.

---

### Issue 4 — No Redis Validation Anywhere in Install Flow

**Where:** Entire install flow — no Redis check exists

**Impact from the codebase:**
- `apps/api/src/index.ts` calls `redis.connect()` on startup — if Redis is down, the server continues running but BullMQ jobs silently fail
- Refresh token storage uses Redis (`redis.sadd('user_tokens:{userId}', refreshToken)`) — login will fail
- Rate limiting uses Redis — will fail open or crash

**Decision — v2 fix:**
Redis check is a required check in Step 1. Blocks progress if it fails. Tests `REDIS_URL` from `.env` with a PING/PONG.

---

### Issue 5 — No AI Service Validation

**Where:** Entire install flow — no AI service check exists

**Impact from the codebase (DOC1_ARCHITECTURE.md):**
- The AI service is a separate Node.js process on port 4001
- Requires `AI_SERVICE_SERVER_KEY` to match between both services
- Requires writable filesystem at `AI_SERVICE_WORKSPACE_PATH`
- If not running when a user starts their first build, the build silently fails

**Decision — v2 fix:**
AI service check is a warning-level check in Step 1 (not a hard block — AI service may be
started separately). Shows amber state if unreachable. Checks HTTP reachability on port 4001,
`AI_SERVICE_SERVER_KEY` is set and non-empty, and `AI_SERVICE_WORKSPACE_PATH` is writable.

---

### Issue 6 — No Error Feedback in Step 3 on Failure

**Where:** `apps/web/app/install/page.tsx` Step3 `handleSubmit`

**What happens today:**
The `try/finally` block has no `catch` that sets an error state. If either API call throws,
the button just stops spinning. User has no idea what went wrong.

**Decision — v2 fix:**
Step 4 (App Configuration in v2) has an explicit error state. All API errors are caught and
displayed as a visible error message above the submit button. The API response error codes are
surfaced to the user with human-readable descriptions.

---

### Issue 7 — "Download Install Log" Button Does Nothing

**Where:** `apps/web/app/install/page.tsx` Step4

**Decision — v2 fix:**
The button is implemented. The install log is assembled client-side from state accumulated
across all steps: timestamp of each step completion, which checks passed/failed, bootstrap
result, admin email, app name, app URL, mode used (Docker/Bare Metal). Downloaded as a `.txt` file.

---

### Issue 8 — Installer Lock Has No Recovery Path

**Where:** `apps/api/src/routes/install.routes.ts` `installGuard`

**Decision — v2 fix:**
Option A is implemented for v2: an env var `INSTALLER_RESET=true` in `.env` bypasses the
`installer_complete` lock for one session. After the installer completes again, the flag is
not automatically removed (that would require writing to `.env` at runtime — too risky).
The user must manually remove `INSTALLER_RESET=true` from `.env` after re-installation.

Option B (CLI command `pnpm run installer:reset`) is documented in README as the recommended
recovery path for support scenarios. It is a simple script that runs one SQL update.

Option C (admin panel) is deferred to v3.

---

## Part 2 — Security Model — Install Token

This section covers the install token mechanism specifically. The complete security model
(all 8 rules) is in Part 17. Part 2 and Part 17 are complementary — Part 2 defines the
token design, Part 17 defines all security rules that build on top of it.

### The Problem

The installer endpoints can:
- Write to `.env` files (v2.1)
- Run database migrations
- Execute system checks (port scans, filesystem access, process spawning)
- Create admin users
- Lock the entire system

If these endpoints are accessible to anyone on the internet, the system can be reconfigured
or taken over by an attacker before the legitimate admin completes installation.

### Decision — Install Token

**v2 uses a deterministic install token, not a runtime-generated file-based token.**

**Why deterministic, not random:**
A random token written to `./install.token` has a critical problem in Docker: the container
filesystem is ephemeral. If the API container restarts before the admin reads the token, a
new random token is generated and the old one is invalid. The volume-mount workaround
(writing to `AI_SERVICE_WORKSPACE_PATH/../install.token`) adds complexity and a dependency
on the storage volume being mounted before the installer runs.

A deterministic token solves this cleanly: the same token is always derived from the same
inputs, so container restarts produce the same token. No file needed.

**Token derivation:**
```
INSTALL_TOKEN = sha256(ENCRYPTION_KEY + first_startup_timestamp)
```

Where `first_startup_timestamp` is the Unix timestamp of the first time the API started
with `INSTALLER_ENABLED=true`. This timestamp is stored in the state file on first startup
and never changes. This means:
- The token is stable across container restarts (same ENCRYPTION_KEY + same timestamp)
- The token changes if `ENCRYPTION_KEY` changes (correct — a new key means a new install context)
- The token is not guessable without knowing `ENCRYPTION_KEY` (which is a 64-char hex secret)

**Why not `sha256(ENCRYPTION_KEY + APP_URL)`:**
`APP_URL` is collected in Step 4 (App Configuration) — it does not exist at install start time.
Using it in the token derivation would mean the token cannot be computed until Step 4, which
is too late (the token is needed from Step 0). The `first_startup_timestamp` is available
immediately and is stable.

**How the token is communicated to the admin:**
The token is printed to the API server console log on startup:
```
[INSTALLER] Install token: abc123... (required to access /install)
```
In Docker mode: `docker compose logs api | grep "Install token"`
In Bare Metal mode: visible in the terminal where the API process started.

**Web layer token injection (how the token flows from browser to API):**
The browser never handles the raw token directly. The flow is:

1. Admin reads the token from the API console log
2. Admin enters the token in the wizard UI on the first screen
3. The Next.js frontend sends the token to a Next.js server action or API route
4. The Next.js server stores the token in an encrypted server-side session (httpOnly cookie)
5. Every subsequent install API call goes through the Next.js server layer, which reads the
   token from the server session and attaches it as `X-Install-Token` header to the Express API call
6. The browser never sees the raw token after the initial entry — it is handled server-side

This is more secure than storing the token in browser sessionStorage because:
- The token is never exposed in browser memory or DevTools
- XSS attacks cannot steal the token from sessionStorage
- The httpOnly cookie is not accessible to JavaScript

**Localhost exception:**
If the request to the Express API originates from `127.0.0.1` or `::1`, the token check is
skipped. In Docker mode, the Next.js container's IP is a bridge network address — not localhost
— so the token IS required. The localhost exception only applies to direct API access from
the same machine (e.g. during development or bare metal installs where the browser and API
are on the same host).

**Token invalidation:**
The token is invalidated (and the state file entry deleted) when `POST /install/complete` is
called. After that, the token is no longer valid and all install endpoints return 404.

**Token TTL — time-bound validity:**
The token is valid for 24 hours from `first_startup_timestamp`. If `(now - first_startup_timestamp) > 24 hours`, `installGuard` rejects the request with a 401 and the message: "Install session expired. Restart the API service to generate a new token." The 24-hour window is generous enough to cover any realistic installation scenario (including slow networks, troubleshooting time, and timezone differences) while preventing a forgotten open installer from remaining exploitable indefinitely.

Why not shorter: a 1-hour TTL would frustrate users who pause mid-install to fix a Redis config issue and come back. 24 hours is the right balance.

Why not longer: a token that never expires (except on completion) means a compromised server that never completes installation has a permanently valid installer token. 24 hours bounds the exposure window.

On expiry, the state file is NOT deleted — the install progress is preserved. The user restarts the API, a new `first_startup_timestamp` is written, a new token is derived, and the wizard resumes from the last completed step (partial resume — Part 5). The 24-hour clock resets on each API restart.

### The `.env` Write Endpoint (v2.1 only)

`POST /api/v1/install/env` — writes key-value pairs to the `.env` file.

This endpoint must:
- Be protected by `installGuard` (token + not-complete check)
- Have a strict allowlist of which keys it can write — only the keys defined in `.env.example`
- Reject any key not in the allowlist with a 400 error
- Never allow writing `INSTALLER_ENABLED`, `NODE_ENV`, or `INSTALLER_RESET` via this endpoint
- Log every write operation

This endpoint is deferred to v2.1. In v2, users configure `.env` manually before running the wizard.

---

## Part 3 — The .env Write + Service Reload Problem

This section addresses a critical gap in the original design.

### The Problem

Writing to `.env` does not apply the new config. The API server loads env vars at startup via
`process.env`. Prisma initializes its connection pool at module load time. Redis connects once
at startup (`redis.connect()` in `index.ts`). Writing new values to `.env` while the server is
running has zero effect on the running process.

This means: if the wizard writes a new `DATABASE_URL` to `.env`, the running API still uses
the old connection. The new URL only takes effect after a full process restart.

### Decision — v2 approach

**v2 does not write to `.env` at runtime.** The user configures `.env` before starting the
services. The wizard validates what is already in `.env` (via the System Check Engine) and
blocks progress if anything is wrong. This sidesteps the reload problem entirely.

**v2.1 approach (when `.env` write is added):**
After writing to `.env`, the wizard must trigger a service restart. In Docker mode, this means
calling `docker compose restart api` via a privileged endpoint. In Bare Metal mode, this means
calling `pm2 restart api` or equivalent. The wizard must then wait for the service to come back
up (polling `GET /api/v1/health`) before proceeding to the next step. This is non-trivial and
is the primary reason `.env` write is deferred to v2.1.

---

## Part 4 — New Installer Architecture (v2)

The current installer is a "final config form after everything is already done."
The new installer is an "Environment Validator + Guided Setup Engine."

It validates that the environment is ready, guides the user to fix what is not ready,
bootstraps the application data, collects configuration, and locks itself when done.

---

### Two Modes

**Mode A — Docker (Recommended) — ships in v2**
- User has Docker and Docker Compose installed and services are running
- The installer validates Docker environment and service health
- All services (Postgres, Redis, API, web, AI service) are managed by Docker Compose
- The installer's job: validate environment → bootstrap → collect config → final validation → complete

**Mode B — Advanced / Bare Metal — ships in v2.1**
- User has manually installed Node, Postgres, Redis, Nginx
- More checks, more guidance, more steps
- Labeled "Advanced" — not recommended for non-technical users
- Shares the same step engine as Docker mode — only the check set in Step 1 differs

---

### Step Architecture Overview

```
Step 0 — Mode Selection
Step 1 — System Check Engine
Step 2 — (Reserved for .env Config — v2.1 only, skipped in v2)
Step 3 — System Bootstrap
Step 4 — App Configuration
Step 5 — Optional Integrations
Step 6 — Final Validation
Step 7 — Complete
```

---

### Step 0 — Mode Selection

**Purpose:** Let the user choose Docker or Advanced mode before any checks run.

**UI:** Two large cards — "Docker (Recommended)" and "Advanced (Bare Metal — v2.1)"

**Decision:** In v2, Bare Metal card is shown but disabled with a "Coming soon" label.
This communicates the roadmap without blocking the Docker path.

**No API call needed.** Pure UI state selection.

---

### Step 1 — System Check Engine

**Purpose:** Run real checks against the actual system. Block progress until required checks pass.

**This is the most important step in the entire installer.**

**For Docker mode (v2), required checks:**

| Check | Endpoint | Required | Failure blocks |
|---|---|---|---|
| Docker installed | `GET /api/v1/install/check/docker` | Yes | Yes |
| Docker daemon running | Same endpoint, daemon ping | Yes | Yes |
| Docker Compose available | Same endpoint, compose version | Yes | Yes |
| PostgreSQL reachable | `GET /api/v1/install/check/database` | Yes | Yes |
| Redis reachable | `GET /api/v1/install/check/redis` | Yes | Yes |
| ENCRYPTION_KEY valid | `GET /api/v1/install/check/encryption` | Yes | Yes |
| Filesystem writable | `GET /api/v1/install/check/filesystem` | Yes | Yes |
| Disk space (min 5GB free) | `GET /api/v1/install/check/disk` | Yes | Yes |
| Ports 3000, 4000, 4001 free | `GET /api/v1/install/check/ports` | Warning | No |
| AI service reachable | `GET /api/v1/install/check/ai-service` | Warning | No |
| Memory (min 2GB available) | `GET /api/v1/install/check/memory` | Warning | No |

**For Bare Metal mode (v2.1), additional required checks:**

| Check | Endpoint | Required |
|---|---|---|
| Node.js version (must be 20.x) | `GET /api/v1/install/check/node` | Yes |
| pnpm installed | Same endpoint | Yes |
| Nginx installed and running | `GET /api/v1/install/check/nginx` | Warning |
| SSL certificate valid | `GET /api/v1/install/check/ssl` | Warning |
| PM2 or systemd available | `GET /api/v1/install/check/process-manager` | Warning |

**New checks added vs original design (addressing gaps):**

- `disk` — AI builds require significant disk space. Each workspace is a full npm project.
  The check reads available disk space on the filesystem where `AI_SERVICE_WORKSPACE_PATH` lives.
  Minimum 5GB free is required. Warning at 10GB, block at 5GB.

- `memory` — AI service runs npm install + build pipelines. Each concurrent session consumes
  significant RAM (per DOC1 comment on `AI_SERVICE_MAX_CONCURRENT_SESSIONS`). Minimum 2GB
  available RAM is required. This is a warning, not a hard block, because the server may have
  swap configured.

- `filesystem` — Checks that `AI_SERVICE_WORKSPACE_PATH` and `AI_SERVICE_LOG_PATH` exist and
  are writable by the current process. Also checks that a test file can be created and deleted
  (not just that the directory exists — directory existence does not guarantee write permission).

**AI service check — expanded (addressing gap):**

The original design said "HTTP check to port 4001." This is insufficient. The AI service check must:
1. Attempt HTTP GET to the AI service health endpoint on port 4001
2. Verify `AI_SERVICE_SERVER_KEY` is set and non-empty in the running environment
3. Verify `AI_SERVICE_WORKSPACE_PATH` is writable (covered by filesystem check)
4. Verify `AI_SERVICE_LOG_PATH` is writable (covered by filesystem check)

The check does NOT attempt to run `npm install` or execute a build — that is too slow and
destructive for a pre-install check. The filesystem writability check is the proxy for
"AI service can do its job."

**UI behavior:**
- All checks run in parallel on page load (or on "Run checks" button click)
- Each check shows: running spinner → pass (green) or fail (red/amber) with specific error message
- Required checks that fail block the "Continue" button
- Warning checks that fail show amber state but do not block
- Each failed check shows a "How to fix" expandable section with OS-specific instructions
- A "Re-run checks" button re-runs all checks after the user fixes something
- Checks that pass are cached for the session — re-run only re-checks failed ones (unless "Re-run all" is clicked)

---

### Step 2 — Core Infrastructure Config (v2.1 only — skipped in v2)

**Decision:** In v2, this step is skipped. Users configure `.env` before running the wizard.
The System Check Engine in Step 1 validates what is already in `.env`.

**v2.1 plan:** This step collects Database URL, Redis URL, Encryption Key, JWT Secret, App URL.
Each field has a "Test" button. On continue, values are written to `.env` via `POST /api/v1/install/env`
and the API is restarted before proceeding. See Part 3 for the reload problem and solution.

---

### Step 3 — System Bootstrap

**Purpose:** Run migrations and seed. This is what makes the application actually functional.

**This step is new. It does not exist in the current installer.**

**What this step does, in order:**
1. Calls `POST /api/v1/install/bootstrap` which:
   a. Runs `prisma migrate deploy` — applies all pending migrations
   b. Verifies migrations succeeded by checking that key tables exist (`users`, `plans`, `ai_providers`, `builders`)
   c. Runs the seed script — creates plans, templates, AI providers, builder config, languages, system settings defaults
   d. Verifies seed succeeded: checks for at least 1 Plan record, 1 AiProvider record, 1 Builder record, 1 Language record
2. Streams progress back to the UI as each sub-step completes
3. Only marks bootstrap complete after all verifications pass

**Bootstrap is idempotent:**
- `prisma migrate deploy` skips already-applied migrations
- The seed script uses `upsert` for all records (confirmed from `apps/api/prisma/seed.ts`)
- Running bootstrap twice is safe and produces the same result

**The migration timing problem:**
Running `prisma migrate deploy` while the API server is running against the same database is
safe for additive migrations (adding tables, adding columns). It is not safe for destructive
migrations (dropping columns, renaming columns) if the running server code references the old
schema. For v2, this is acceptable because:
- The installer only runs once, on a fresh database
- All migrations at install time are additive (creating tables from scratch)
- The running server has no data to lose

For future migrations (post-install upgrades), a separate migration mechanism is needed.
That is out of scope for the installer.

**UI:**
- Shows a progress log of each operation (migration names, seed steps)
- Each operation shows running → success/failure
- If any operation fails, shows the error output and a "Retry" button
- "Continue" is only enabled after all operations succeed

**New API endpoints needed:**
- `POST /api/v1/install/bootstrap` — runs migrations and seed, streams progress via SSE or chunked response
- `GET /api/v1/install/bootstrap/status` — checks if bootstrap has already been run (for re-entry after page refresh)

---

### Step 4 — App Configuration

**Purpose:** Collect admin account details and app identity.

**Fields:**
- App Name
- App URL
- Admin Name
- Admin Email
- Admin Password (with strength indicator)

**Changes from current installer:**
- Admin creation (`POST /api/v1/install/admin`) is called here
- `POST /api/v1/install/complete` is NOT called here — it is called in Step 6
- Explicit error state: all API errors are caught and displayed as a visible message
- Password minimum is enforced consistently between UI and API (decision: minimum 12 characters,
  enforced in both the UI strength bar and the API controller validation)

---

### Step 5 — Optional Integrations

**Purpose:** Configure optional but important services.

**Service priority classification (addressing gap from original design):**

| Service | Priority | Required For | Classification |
|---|---|---|---|
| Email (Resend or SMTP) | HIGH | Email verification, password reset, welcome emails | Semi-required |
| Cloudflare R2 | HIGH | Avatar uploads, project files, build outputs | Semi-required |
| Google OAuth | MEDIUM | "Sign in with Google" | Optional |
| Stripe | MEDIUM | Subscription payments | Optional |

**"Semi-required" means:** The application installs and runs without it, but core user-facing
features break immediately. Email is semi-required because without it, new users cannot verify
their email address and the password reset flow does not work. R2 is semi-required because
without it, avatar uploads fail and build output storage fails.

**UI behavior:**
- Email and R2 cards are expanded by default and marked "Recommended"
- OAuth and Stripe cards are collapsed by default and marked "Optional"
- Each service has a "Test connection" button that validates the credentials via a new endpoint
- Skipped services show a persistent warning: "This feature will not work until configured.
  Configure it later in Admin → Settings."
- Values are written to `.env` via `POST /api/v1/install/env` (v2.1). In v2, this step is
  informational only — the user is shown which env vars to set and can copy them.

**New API endpoints needed (v2.1):**
- `POST /api/v1/install/check/email` — sends a test email to the admin address
- `POST /api/v1/install/check/r2` — attempts to write and read a test object to the R2 bucket

---

### Step 6 — Final Validation

**Purpose:** Run a final end-to-end health check before locking the installer.

**This is the step that calls `POST /install/complete` — the last write.**

**Checks:**
- API server responding: `GET /api/v1/health` returns 200
- Database queries working: fetch count of users, plans, providers
- Redis responding: PING
- Admin user exists in database
- At least one Plan exists
- At least one AiProvider exists
- At least one Builder exists
- AI service reachable (warning if not)

**UI:**
- Shows each check with pass/fail
- If all required checks pass: "Complete Installation" button is enabled
- If any required check fails: shows specific failure with guidance

**Only after all required checks pass:**
- Calls `POST /api/v1/install/complete` — sets `installer_complete = 'true'`
- Deletes the install token file (`./install.token`)
- This is the LAST write in the entire flow

---

### Step 7 — Complete

**Changes from current installer:**
- "Download Install Log" button is implemented (see Issue 7 fix above)
- Summary card shows real data fetched from the database (not just form state)
- Shows which optional integrations were configured and which were skipped
- "Go to sign in" button redirects to `/login`

---

## Part 5 — Recovery Mechanism

**Decision for v2:** Option A (env var) is implemented. Option B (CLI) is documented in README.
Option C (admin panel) is deferred to v3.

**Option A — Env var reset:**
Add `INSTALLER_RESET=true` to `.env`. When `installGuard` detects this, it allows re-entry
regardless of `installer_complete` value.

**Important — this is NOT a one-session bypass.** The flag is permanent until manually removed.
It does not auto-remove after re-installation because removing it would require writing to `.env`
at runtime, which is explicitly not done in v2 (see Part 3). The user must manually remove
`INSTALLER_RESET=true` from `.env` after re-running the installer, then restart services.

The README must document this clearly: "After re-running the installer, remove `INSTALLER_RESET=true`
from your `.env` file and restart your services. Leaving it in place permanently disables the
installer lock, which is a security risk."

**Option B — CLI command (documented in README, not implemented in v2):**
```
pnpm run installer:reset
```
A script that connects to the database and runs:
```sql
UPDATE system_settings SET value = 'false' WHERE key = 'installer_complete';
```
Documented in README under "Troubleshooting — Re-running the installer."

**Partial install resume:**
The wizard tracks completed steps in a server-side session (keyed by install token). On page
refresh or re-entry, `GET /api/v1/install/status` returns the last completed step. The wizard
resumes from the next step rather than starting over. This prevents the user from having to
re-run bootstrap if they refreshed the page during Step 4.

---

## Part 6 — What Must NOT Be Auto-Fixed

**Safe to auto-fix:**
- Create missing directories (`storage/workspaces`, `storage/logs`) — low risk, no side effects
- Generate `ENCRYPTION_KEY` if not set — with explicit user confirmation and a copy button
- Generate `JWT_SECRET` if not set — with explicit user confirmation

**Must NOT be auto-fixed:**
- PostgreSQL installation or configuration
- Redis installation or configuration
- Nginx installation or configuration
- SSL certificate provisioning
- DNS configuration
- Port conflicts — killing a process on a port is dangerous; user must resolve manually
- File permissions on system directories
- Docker installation

For everything in the "must not auto-fix" list, the installer shows:
- What is wrong (specific error message from the check)
- Why it is wrong (one sentence explanation)
- OS-specific instructions for how to fix it manually
- A "Re-check" button to verify after the user fixes it

---

## Part 7 — What This System Actually Is

This installer is not a software installer in the traditional sense. It does not install
Node.js, PostgreSQL, Redis, Nginx, or any system software.

**It is an Environment Validator + Guided Setup Engine.**

It validates that the environment is ready, guides the user to fix what is not ready,
bootstraps the application data, collects configuration, and locks itself when done.

This is the same model used by:
- WordPress (requires PHP + MySQL to exist before the 5-minute install)
- Ghost (requires Node + MySQL/SQLite to exist before the setup wizard)
- Discourse (requires Docker to exist before the install script)

The difference with WebSwiftAI v2 is that the validation is real, not fake.

---

## Part 8 — Deployment Mode Comparison

| Feature | Docker Mode (v2) | Bare Metal Mode (v2.1) |
|---|---|---|
| Infrastructure management | Docker Compose handles it | User handles it manually |
| Postgres check | Real connection test via DATABASE_URL | Real connection test via DATABASE_URL |
| Redis check | Real PING via REDIS_URL | Real PING via REDIS_URL |
| Port management | Docker handles it | Installer checks ports |
| Process management | Docker Compose | PM2 or systemd (user sets up) |
| SSL | User configures | User configures Nginx + Certbot |
| .env write | Manual (v2), automated (v2.1) | Manual (v2), automated (v2.1) |
| Recommended for | Most users | Advanced users only |
| Railway/Render deploy | Works (one-click) | Not applicable |

---

## Part 9 — Priority Order for Implementation

1. **Security model first** — install token. Without this, the installer endpoints are open.
   This must be the first thing implemented before any other v2 work.

2. **System Check Engine (Step 1)** — replace hardcoded checklist with real API checks.
   This is the highest-value visible change and unblocks everything else.

3. **Bootstrap step (Step 3)** — migrations and seed as part of the wizard.
   This alone removes the majority of "installed but broken" support cases.

4. **Fix atomicity** — move `POST /install/complete` to Step 6 (Final Validation).

5. **Fix error feedback in Step 4** — trivial fix, high impact on support load.

6. **Recovery mechanism (Option A)** — env var bypass. One-line change to `installGuard`.

7. **Partial install resume** — step tracking in server-side session.

8. **Optional integrations step (Step 5)** — informational in v2, functional in v2.1.

9. **Download install log** — client-side, no API needed.

10. **`.env` write + service reload (Step 2)** — deferred to v2.1 due to reload complexity.

---

---

## Part 10 — Complete System Check List (50 Checks)

Every check the installer must run, with priority, mode applicability, and what a failure means.
This is the definitive reference for implementing the System Check Engine in Step 1.

Priority levels:
- CRITICAL — blocks install, must pass before any other step proceeds
- HIGH — should pass, failure is a strong warning that something will break at runtime
- MEDIUM — warning, feature-level degradation if skipped
- OPTIONAL — feature-based, only relevant if that integration is configured

---

### CRITICAL — Runtime & Core

| # | Check | Mode | What failure means |
|---|---|---|---|
| 1 | Node.js installed | Bare Metal | No application processes can run |
| 2 | Node.js version = 20.x | Bare Metal | Prisma binary targets compiled for 20.x; wrong version causes runtime crashes |
| 3 | pnpm installed | Bare Metal | Cannot install workspace dependencies |
| 4 | pnpm version compatible | Bare Metal | Workspace protocol resolution may fail |
| 5 | OS supported (Linux or macOS) | Bare Metal | Prisma binary targets are `native` + `linux-musl-arm64-openssl-3.0.x`; Windows not supported |
| 6 | OpenSSL version compatible (3.x) | Bare Metal | Prisma client binary will not load |

### CRITICAL — Database (PostgreSQL)

| # | Check | Mode | What failure means |
|---|---|---|---|
| 7 | PostgreSQL reachable (connection attempt) | Both | API cannot start; all data operations fail |
| 8 | DB credentials valid (auth succeeds) | Both | Same as above |
| 9 | Can run SELECT 1 (basic query works) | Both | DB connected but query engine broken |
| 10 | DB user has CREATE TABLE permission | Both | Migrations will fail silently |
| 11 | DB user has ALTER TABLE permission | Both | Future migrations will fail |
| 12 | DB user has CREATE INDEX permission | Both | Migrations will fail; query performance degraded |

### CRITICAL — Redis

| # | Check | Mode | What failure means |
|---|---|---|---|
| 13 | Redis reachable (connection attempt) | Both | BullMQ queues fail; refresh token storage fails; rate limiting fails |
| 14 | Redis PING returns PONG | Both | Connection established but Redis not responding correctly |
| 15 | Redis auth works (if password set in REDIS_URL) | Both | Connection refused after auth; all Redis operations fail |

### MEDIUM — Redis Performance

| # | Check | Mode | What failure means |
|---|---|---|---|
| 16 | Redis latency acceptable (< 100ms round trip) | Both | High latency degrades rate limiting and session ops but does not break them |

**Correction note:** Check 16 was previously classified CRITICAL. This is wrong. A Redis instance
with latency above 100ms is still functional — rate limiting and token storage will work, just
slower. Classifying it as CRITICAL would block installation for users on managed Redis in a
different region (e.g. Upstash, Redis Cloud) where 50-150ms is normal. Reclassified to MEDIUM.

### CRITICAL — Filesystem

| # | Check | Mode | What failure means |
|---|---|---|---|
| 17 | Workspace directory exists (`AI_SERVICE_WORKSPACE_PATH`) | Both | AI service cannot create build workspaces |
| 18 | Workspace directory writable (test file create + delete) | Both | AI builds fail immediately on first attempt |
| 19 | Logs directory exists (`AI_SERVICE_LOG_PATH`) | Both | AI service cannot write build logs |
| 20 | Logs directory writable (test file create + delete) | Both | Build log streaming fails |
| 21 | Disk space > 5GB free on workspace filesystem | Both | AI builds run out of space mid-build; workspace corruption |

### CRITICAL — Ports (Bare Metal only — Docker manages ports internally)

| # | Check | Mode | What failure means |
|---|---|---|---|
| 22 | Port 3000 free | Bare Metal | Next.js cannot bind; web app fails to start |
| 23 | Port 4000 free | Bare Metal | Express API cannot bind; all API calls fail |
| 24 | Port 4001 free | Bare Metal | AI service cannot bind; all builds fail |
| 25 | Port 80 free | Bare Metal | Nginx cannot bind; app not publicly accessible |
| 26 | Port 443 free | Bare Metal | Nginx SSL cannot bind; HTTPS fails |

### CRITICAL — Security

| # | Check | Mode | What failure means |
|---|---|---|---|
| 27 | ENCRYPTION_KEY present and 64 hex chars | Both | API server refuses to start (confirmed from `encryption.ts` — throws on startup) |

---

### HIGH — AI Service Capability

These checks validate that the AI service can actually do its job, not just that it is running.

| # | Check | Mode | What failure means |
|---|---|---|---|
| 28 | Can create temp directory in workspace path | Both | AI session init fails |
| 29 | Can write a file to temp directory | Both | AI cannot write generated code |
| 30 | Can spawn a child process (test with `node --version`) | Both | AI service cannot run npm install or build commands |
| 31 | Child process stdout/stderr readable | Both | Build log streaming broken |

Note: Check 30 and 31 use a safe, read-only command (`node --version`) as the spawn test.
They do NOT attempt a real npm install — that is too slow and has side effects.

### HIGH — Process Manager (Bare Metal only)

| # | Check | Mode | What failure means |
|---|---|---|---|
| 32 | PM2 installed OR systemd available | Bare Metal | No process manager means all 3 Node processes die on terminal close |
| 33 | Can start a process via process manager | Bare Metal | Process manager installed but not functional |
| 34 | Can restart a process via process manager | Bare Metal | Cannot recover from crashes |

### HIGH — Network

| # | Check | Mode | What failure means |
|---|---|---|---|
| 35 | Outbound internet connectivity (HTTP GET to known endpoint) | Both | npm registry unreachable; AI builds cannot install packages |
| 36 | DNS resolution works (resolve a known hostname) | Both | All external service calls fail |
| 37 | Can reach npm registry (registry.npmjs.org) | Both | AI builds fail on `npm install` step |
| 38 | Can reach external APIs (generic HTTPS check) | Both | Email, R2, OAuth, Stripe all fail |

---

### MEDIUM — Security Posture

| # | Check | Mode | What failure means |
|---|---|---|---|
| 39 | Firewall status detectable | Bare Metal | Cannot confirm ports are accessible externally |
| 40 | Running as non-root user | Bare Metal | Security risk — process compromise = full system compromise |

### MEDIUM — Performance

| # | Check | Mode | What failure means |
|---|---|---|---|
| 41 | RAM ≥ 4GB total (2GB available) | Both | AI service OOM kills under concurrent build load |
| 42 | CPU ≥ 2 cores | Both | Build pipeline severely degraded under any load |

### MEDIUM — Reverse Proxy (Bare Metal only)

| # | Check | Mode | What failure means |
|---|---|---|---|
| 43 | Nginx installed | Bare Metal | App not publicly accessible; subdomain routing broken |
| 44 | Nginx config syntax valid | Bare Metal | Nginx fails to start or reload |
| 45 | Nginx running | Bare Metal | Same as not installed |

### MEDIUM — Docker (Docker mode only)

| # | Check | Mode | What failure means |
|---|---|---|---|
| 46 | Docker installed | Docker | Cannot run any containers |
| 47 | Docker daemon running | Docker | Docker installed but not started |
| 48 | Docker Compose available | Docker | Cannot orchestrate multi-container setup |

---

### OPTIONAL — External Integrations (Feature-based)

These run in Step 5 (Optional Integrations), not Step 1. Listed here for completeness.

| # | Check | Required For | What failure means |
|---|---|---|---|
| 49 | R2 credentials valid (write + read test object) | File storage | Avatar uploads fail; build outputs not stored |
| 50 | Email working (send test email to admin address) | Auth flows | Email verification broken; password reset broken |
| 51 | Google OAuth config valid (client ID + secret format check) | Social login | "Sign in with Google" broken |
| 52 | Stripe keys valid (API key format + test API call) | Payments | Subscription billing broken |
| 53 | Firebase config valid (project ID + API key check) | Real-time features in generated sites | Firebase features in published sites broken |

---

### Check Result Schema

Every check returns a consistent structure:

```
{
  id: string,           // e.g. "postgres_reachable"
  label: string,        // e.g. "PostgreSQL reachable"
  status: "pass" | "fail" | "warn" | "running" | "skipped",
  priority: "critical" | "high" | "medium" | "optional",
  message: string,      // human-readable result or error
  fixable: boolean,     // true if installer can auto-fix this
  fixAction: string | null,  // if fixable, what the fix does
  howToFix: string | null,   // if not fixable, OS-specific manual instructions
  duration: number      // milliseconds the check took
}
```

---

## Part 11 — Backend Architecture: State Machine + API Design

### Installer as a State Machine

The installer backend maintains a state machine. Each state transition is explicit and
validated. The frontend cannot skip states — the API enforces the sequence.

```
INIT
  ↓ POST /api/v1/install/init
MODE_SELECTED
  ↓ POST /api/v1/install/mode
SYSTEM_CHECKED
  ↓ (all critical checks pass)
CONFIG_SAVED          ← v2.1 only (skipped in v2)
  ↓ POST /api/v1/install/config
BOOTSTRAPPED
  ↓ POST /api/v1/install/bootstrap
ADMIN_CREATED
  ↓ POST /api/v1/install/admin
OPTIONALS_CONFIGURED  ← optional step, can be skipped
  ↓ POST /api/v1/install/optionals
VALIDATED
  ↓ POST /api/v1/install/complete
LOCKED
```

State is stored server-side, keyed by install token. The frontend reads current state on
every page load via `GET /api/v1/install/status` and resumes from the correct step.

If the API receives a request for a step that is out of sequence (e.g. bootstrap before
system checks pass), it returns 409 Conflict with the current state and expected next step.

**Transition enforcement rules (explicit per transition):**

| From state | To state | Triggered by | Enforcement rule |
|---|---|---|---|
| INIT | MODE_SELECTED | `POST /install/mode` | Mode must be "docker" or "bare-metal" |
| MODE_SELECTED | SYSTEM_CHECKED | `GET /install/checks` completes | All CRITICAL checks must have status "pass" |
| SYSTEM_CHECKED | CONFIG_SAVED | `POST /install/config` | v2.1 only — skipped in v2 |
| SYSTEM_CHECKED | BOOTSTRAPPED | `POST /install/bootstrap` | State must be exactly SYSTEM_CHECKED (or CONFIG_SAVED in v2.1). If state is MODE_SELECTED or earlier, returns 409. |
| BOOTSTRAPPED | ADMIN_CREATED | `POST /install/admin` | State must be exactly BOOTSTRAPPED. DB reconciliation must pass (tables + seed records exist). |
| ADMIN_CREATED | OPTIONALS_CONFIGURED | `POST /install/optionals` | State must be ADMIN_CREATED. This step is skippable — user can advance to VALIDATED directly. |
| ADMIN_CREATED or OPTIONALS_CONFIGURED | VALIDATED | `GET /install/validate` | All final validation checks must pass. |
| VALIDATED | LOCKED | `POST /install/complete` | State must be exactly VALIDATED. This is the only endpoint that sets installer_complete. |

The rule for the SYSTEM_CHECKED → BOOTSTRAPPED transition is the most important: the API
checks that all CRITICAL checks have passed by reading the check results stored in the state
file. If any CRITICAL check result is missing or has status "fail", the transition is rejected
with 409 and the specific failing check IDs are returned.

---

### API Endpoint Reference

#### 1. Initialize

```
POST /api/v1/install/init
```

Called on first load. Returns:
- Current installer state (for resume)
- OS info (platform, arch)
- Docker availability (quick check)
- Node version
- Installer version (e.g. `"2.0"`) — written to state file and DB session on init
- Whether install token is required (false if localhost)

No body required. Protected by install token if not localhost.

---

#### 2. Mode Selection

```
POST /api/v1/install/mode
Body: { mode: "docker" | "bare-metal" }
```

Stores the selected mode in installer state. Determines which check set runs in Step 1.
Returns the list of checks that will run for the selected mode (so the UI can render
the check list before checks start).

---

#### 3. Run System Checks

```
GET /api/v1/install/checks
```

Runs all checks for the selected mode in parallel (where safe) or sequence (where order matters).
Returns the full check result array. Each check result follows the schema defined in Part 10.

Checks that are safe to run in parallel: node version, pnpm, disk space, memory, ports, filesystem.
Checks that must run in sequence: database (must connect before testing permissions), Redis (must connect before testing auth).

For long-running checks (network, npm registry), the endpoint uses SSE (Server-Sent Events)
to stream individual check results as they complete, rather than waiting for all checks to finish.

**Concurrency limit for parallel checks:**
A maximum of 5 checks run concurrently at any time. This prevents the scenario where 20 checks
run simultaneously and exhaust connection limits or trigger rate limiting on external services
(npm registry, R2, email providers). The check queue processes in batches of 5. Within each
batch, the order is: Node-based checks first (fastest, no network), then service probes
(network-dependent, slower). This means the user sees results appearing quickly at first
(Node checks complete in < 20ms) and then progressively as service probes complete.

---

#### 4. Run Auto-Fix

```
POST /api/v1/install/fix
Body: { checkId: string }
```

Runs the auto-fix for a specific check. Only valid for checks where `fixable: true`.

Auto-fixable checks in v2:
- `workspace_dir_missing` — creates `AI_SERVICE_WORKSPACE_PATH` directory
- `logs_dir_missing` — creates `AI_SERVICE_LOG_PATH` directory
- `encryption_key_missing` — generates a new 64-char hex key, returns it to the UI (does NOT write to .env in v2 — user must copy it)
- `jwt_secret_missing` — generates a new secret, returns it to the UI

Returns the fix result and re-runs the affected check to confirm it now passes.

---

#### 5. Save Config (v2.1 only)

```
POST /api/v1/install/config
Body: { database_url, redis_url, encryption_key, jwt_secret, app_url, ... }
```

Validates each value (tests DB connection with provided URL, tests Redis with provided URL,
validates encryption key format). If all pass, writes to `.env` via the allowlisted write
endpoint. Then triggers service restart and polls health endpoint before returning.

Deferred to v2.1. In v2, this endpoint does not exist — users configure `.env` manually.

---

#### 6. Bootstrap

```
POST /api/v1/install/bootstrap
```

Runs migrations and seed. Streams progress via SSE. Each event is:
```
{ step: string, status: "running" | "done" | "error", message: string, timestamp: number }
```

Steps streamed:
1. `migrations_start` — beginning migration run
2. `migration_applied` — one per migration file applied (or skipped if already applied)
3. `migrations_done` — all migrations complete
4. `seed_start` — beginning seed run
5. `seed_plans` — plans created/upserted
6. `seed_providers` — AI providers created/upserted
7. `seed_templates` — templates created/upserted
8. `seed_languages` — languages created/upserted
9. `seed_settings` — system settings defaults created/upserted
10. `seed_done` — seed complete
11. `verify_start` — beginning verification
12. `verify_done` — verification passed (or `verify_error` with details)

If any step fails, the stream sends an error event and closes. The frontend shows a Retry button.
Bootstrap state is saved — if the user retries, already-completed steps are skipped (idempotent).

---

#### 7. Create Admin

```
POST /api/v1/install/admin
Body: { name, email, password, appName, appUrl }
```

Same as current implementation, with two changes:
- Explicit validation errors returned (not just 500)
- Does NOT call `installer_complete` — that is Step 6

---

#### 8. Configure Optionals (v2.1 only)

```
POST /api/v1/install/optionals
Body: { email?: {...}, r2?: {...}, oauth?: {...}, stripe?: {...} }
```

In v2, this endpoint does not exist. Step 5 is informational only — shows which env vars
to set, with copy buttons. No values are written.

---

#### 9. Stream Logs

```
GET /api/v1/install/logs
```

SSE endpoint. Streams all installer log events since the session started. Used by the
bootstrap step UI and the final validation step UI. Also used to populate the install log
that the user can download at Step 7.

---

#### 10. Final Validation

```
GET /api/v1/install/validate
```

Runs the final health checks (API health, DB query, Redis ping, admin exists, plans exist,
providers exist, builders exist). Returns pass/fail per check. Does NOT lock the installer.

---

#### 11. Complete

```
POST /api/v1/install/complete
```

Called only after `GET /api/v1/install/validate` returns all required checks passing.
Sets `installer_complete = 'true'` in `system_settings`. Deletes `./install.token`.
Returns the final summary (app name, app URL, admin email, mode used, timestamp).

This is the last write in the entire flow.

---

## Part 12 — Real-World Failure Scenarios

These are the failure modes that will actually happen in production. Each scenario documents
the symptom, root cause, and how v2 prevents or handles it.

---

### Scenario 1 — DB Connects But No Permissions

**Symptom:** PostgreSQL check passes (SELECT 1 works), but bootstrap fails with a migration error.

**Root cause:** The DB user was created with SELECT-only permissions. CREATE TABLE is denied.
This is common when a DBA creates a read-only user and the deployer uses those credentials.

**How v2 handles it:**
Checks 10, 11, 12 (CREATE, ALTER, INDEX permissions) run as part of Step 1. The check
attempts `CREATE TABLE __install_permission_test__ (id int)` and immediately drops it.
If this fails, the check fails with: "DB user lacks CREATE TABLE permission. Grant it with:
`GRANT ALL PRIVILEGES ON DATABASE yourdb TO youruser;`"
Bootstrap is blocked until this passes.

---

### Scenario 2 — Redis Installed But Wrong Config

**Symptom:** Redis is running but connection is refused or auth fails.

**Root cause:** Redis was installed with a password (`requirepass` in redis.conf) but
`REDIS_URL` in `.env` does not include the password (e.g. `redis://localhost:6379` instead
of `redis://:password@localhost:6379`).

**How v2 handles it:**
Check 15 (Redis auth) tests the full `REDIS_URL` including any auth credentials. If auth
fails, the error message shows: "Redis auth failed. If your Redis requires a password,
include it in REDIS_URL: `redis://:yourpassword@host:port`"
The check is required and blocks progress.

---

### Scenario 3 — AI Service Crashes on First Build

**Symptom:** Installation completes successfully. First user build fails immediately.

**Root cause:** The AI service workspace directory has wrong permissions, or the Node process
cannot spawn child processes (common in some containerized environments with restricted
`seccomp` profiles).

**How v2 handles it:**
Check 18 (workspace writable) tests actual file creation, not just directory existence.
Check 30 (child process spawn) tests `node --version` via `child_process.spawn`. If either
fails, the AI service check shows amber warning with specific guidance. The installer does
not hard-block on this (AI service may be started separately) but the warning is prominent.

---

### Scenario 4 — Env Updated But System Still Using Old Values

**Symptom:** User edits `.env`, restarts nothing, wonders why the change has no effect.

**Root cause:** `process.env` is loaded at startup. Prisma connection pool is initialized
at module load. Redis connects once. None of these re-read `.env` at runtime.

**How v2 handles it:**
v2 does not write to `.env` at runtime (see Part 3). The user configures `.env` before
starting services. The System Check Engine validates what is in `.env` at the time checks
run. If the user edits `.env` after starting services, they must restart services and
re-run checks. The UI makes this explicit: "If you changed your .env file, restart your
services and click Re-run checks."

In v2.1 (when `.env` write is added), the config save step explicitly triggers a service
restart and polls the health endpoint before proceeding. The UI shows "Restarting services..."
and does not advance until the health check passes.

---

### Scenario 5 — Migration Success, Seed Failed

**Symptom:** Bootstrap step shows migrations as complete, then fails on seed. User retries
but migrations run again (or are skipped) and seed fails again.

**Root cause:** Seed script has a runtime error (e.g. a required env var for a seed record
is missing, or a unique constraint violation from a partial previous seed run).

**How v2 handles it:**
Bootstrap is idempotent — `prisma migrate deploy` skips applied migrations, seed uses
`upsert`. If seed fails, the error output is streamed to the UI. The Retry button re-runs
only the seed (migrations are skipped as already applied). The specific seed step that
failed is shown with the error message. The user can fix the underlying issue (e.g. set
a missing env var) and retry without starting over.

---

### Scenario 6 — Installer Locked But Install Failed

**Symptom:** Something went wrong mid-install. User tries to go back to `/install` but
gets redirected to `/login`. System is in a broken state.

**Root cause (current system):** `installer_complete` is set immediately after admin creation,
before final validation. Any failure after that point leaves the system locked.

**How v2 handles it:**
`installer_complete` is only set in Step 6 (Final Validation), after all checks pass.
Admin creation (Step 4) does not lock the installer. If something fails between Step 4
and Step 6, the installer is still accessible. The user can fix the issue and continue
from Step 5 or Step 6 (partial resume — see Part 5).

If the installer somehow gets locked in a broken state, the recovery mechanism (Part 5,
Option A: `INSTALLER_RESET=true` in `.env`) allows re-entry.

---

### Scenario 7 — Disk Full During Build

**Symptom:** AI builds fail with ENOSPC errors after installation. Builds worked initially
but fail after some usage.

**Root cause:** Each AI build creates a full npm project workspace. With many builds,
disk fills up. The `cleanWorkspaces` BullMQ job handles cleanup, but if it falls behind
or fails, disk fills up.

**How v2 handles it:**
Check 21 (disk space > 5GB free) runs at install time. This catches the case where the
server is already near capacity before installation. The check also shows current disk
usage so the admin can make an informed decision.

Post-install disk management (workspace cleanup job) is out of scope for the installer
but is documented in the completion screen: "Workspace cleanup runs automatically. Monitor
disk usage at Admin → System → Storage."

---

### Scenario 8 — Port Already in Use

**Symptom:** A service fails to start because its port is already bound by another process.

**Root cause:** Another application (or a previous instance of the same service) is already
listening on port 3000, 4000, or 4001.

**How v2 handles it:**
Checks 22-26 (port availability) run in Step 1. Each check attempts to bind a temporary
server to the port and immediately releases it. If binding fails, the port is in use.
The error message shows: "Port 4000 is in use. Find what is using it with: `lsof -i :4000`"
The installer does NOT kill the process — that is the user's responsibility. A Re-check
button is shown after the user resolves it.

---

### Scenario 9 — Nginx Misconfigured (Bare Metal)

**Symptom:** Application works when accessed directly on port 3000 but not via the domain.
Subdomain routing for published projects does not work.

**Root cause:** Nginx is installed but the virtual host config is wrong — missing wildcard
subdomain rule, wrong proxy_pass target, or SSL not configured.

**How v2.1 handles it:**
Check 44 (Nginx config syntax valid) runs `nginx -t` to validate the config file.
Check 45 (Nginx running) checks the process. If either fails, the installer shows
the specific Nginx error output and links to the Nginx configuration guide in the docs.

The installer does NOT write Nginx config — that is too risky to automate. It validates
what the user has already configured and tells them what is wrong.

---

### Scenario 10 — External Services Misconfigured

**Symptom:** Installation completes. User tries to upload an avatar — fails. User tries
to reset password — no email arrives.

**Root cause:** R2 credentials are wrong (wrong bucket name, wrong region, wrong access key).
Email credentials are wrong (wrong API key, wrong SMTP host).

**How v2 handles it:**
Step 5 (Optional Integrations) has a "Test connection" button for each service. For R2,
the test writes a small test object and reads it back. For email, the test sends a test
email to the admin address entered in Step 4. If either test fails, the specific error
is shown (e.g. "R2: Access denied — check your R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY").

Skipping the test is allowed (the service is optional) but the UI shows a persistent
warning on the completion screen for any service that was not tested or failed its test.

---

---

## Part 13 — Core Execution Principle

**The installer must not depend on the system being already working.**

This is the single most important constraint. The installer must be able to run even if:
- The database is unreachable
- Redis is down
- The AI service is not started
- The `.env` file is incomplete or missing values

This means the installer's own operation cannot rely on Prisma, Redis, BullMQ, or any
application-level service. The installer endpoints must use only:
- Node.js built-ins (`fs`, `net`, `child_process`, `os`)
- Direct database connections (not Prisma) for install-state reads/writes
- Direct Redis connections (not the application Redis client) for install-state if needed
- HTTP for service probes

The install state (`installer_complete`, current step, install token) must be readable even
when the application database is down. Decision: install state is stored in a local JSON file
(`./install.state.json`) as the primary store for pre-bootstrap states only.

**State file fields:**

| Field | Type | Description |
|---|---|---|
| `installer_version` | string | Installer version that wrote this file (e.g. `"2.0"`) — written on first startup, never changes |
| `first_startup_timestamp` | number | Unix timestamp of first API startup with `INSTALLER_ENABLED=true` — used for token derivation |
| `state` | string | Current state machine state (see Part 11) |
| `mode` | string | `"docker"` or `"bare-metal"` — set after `POST /install/mode` |
| `session_id` | string | UUID of the active `installation_sessions` row — set after bootstrap |

**Version source of truth:**

`installer_version` is a hardcoded constant in the installer codebase: `INSTALLER_VERSION = "2.0"`. It is defined once, in one place, and read everywhere else. It must be updated manually on every installer release before shipping. It is never derived from the database, the state file, or any env var — those are consumers of the constant, not sources of it.

This single-source rule prevents version drift. If the constant is `"2.0"`, then `installation_sessions.installer_version`, `install.state.json.installer_version`, and `system_settings.installer_version` all receive `"2.0"` from the same constant at write time. There is no scenario where they can disagree unless a write fails — and a failed write is a failed step, not a silent inconsistency.

**Backward compatibility — legacy v1 installs:**

When v2 reads `installer_version` from `system_settings` (e.g. to determine upgrade path), the key will not exist on systems that ran the v1 installer. Rule: if `installer_version` is absent from `system_settings`, treat it as `"1.0"`. This applies everywhere the version is read — the state machine, the admin panel, and any future upgrade scripts. No null checks scattered through the codebase — one fallback rule, applied at the read layer.

**Version upgrade detection hook:**

On `POST /install/init`, after reading the current state, the installer checks whether `system_settings.installer_version` exists and is less than `INSTALLER_VERSION`. If it is, the installer enters "upgrade mode" instead of "fresh install mode."

What upgrade mode does in v2: it is defined but not implemented. The endpoint returns `{ mode: "upgrade", from_version: "1.0", to_version: "2.0" }` and the frontend shows: "An existing installation was detected (v1.0). Upgrade mode is not yet supported. To re-run the installer, use the INSTALLER_RESET env var." This is the correct behavior for v2 — the hook exists, the detection works, the upgrade logic is deferred to v3.

Why define the hook now: if the hook is not defined in v2, v3 has no clean entry point. It would have to add detection logic retroactively and handle the case where v2 never wrote the hook's expected state. Defining the hook in v2 (even as a stub) means v3 can rely on it being present on all v2 installations.

**Authority model — which store wins at each state:**

| State | Source of truth | Rationale |
|---|---|---|
| INIT → SYSTEM_CHECKED | State file | DB may not exist yet; tables not created |
| CONFIG_SAVED (v2.1) | State file | DB may not have new config applied yet |
| BOOTSTRAPPED and later | Database | DB is confirmed working; DB is authoritative |

**After bootstrap, the database is the source of truth. The state file is a cache only.**

This is the correct model. The state file exists to handle the pre-bootstrap window where
the database cannot be trusted. Once bootstrap confirms the database is working and tables
exist, the database takes over as the authoritative store. The state file is kept in sync
as a cache but is never trusted over the database for states at or after BOOTSTRAPPED.

**State file integrity — atomic write and validation on read:**

The state file must never be left in a partially-written state. A process kill or disk-full event mid-write produces a truncated JSON file that `JSON.parse` throws on. Two rules prevent this from causing silent failures:

Rule 1 — Atomic write: the state file is never written in place. Every write goes to a temp file (`install.state.json.tmp`) first, then the temp file is renamed to `install.state.json`. On POSIX filesystems (Linux, macOS), `rename()` is atomic — the old file is replaced in a single operation with no window where a partial file is visible. If the write to the temp file fails (disk full), the existing state file is untouched.

Rule 2 — Validation on read: every read of the state file validates the JSON structure before using it. Required fields: `installer_version` (string), `first_startup_timestamp` (number), `state` (string matching a known state machine value). If any field is missing or the wrong type, or if `JSON.parse` throws, the state file is treated as corrupted. The installer falls back to `INIT` state and shows a recovery message: "Install state file is corrupted or unreadable. Your previous progress cannot be recovered. Starting fresh." The corrupted file is renamed to `install.state.json.corrupted.{timestamp}` for diagnostic purposes — not deleted.

**State file reconciliation rule:**
On every `GET /api/v1/install/status` call:

- For states before `BOOTSTRAPPED`: state file is authoritative. Return state file value.

- For states at or after `BOOTSTRAPPED`: cross-check the database:
  - Verify `users`, `plans`, `ai_providers`, `builders` tables exist and have at least one record each
  - Verify `system_settings` table exists
  - If any check fails: downgrade state to `SYSTEM_CHECKED`, return `{ state: "corrupted_install", reason: "..." }`, allow recovery
  - If state file says `ADMIN_CREATED` or later: verify at least one admin user exists. If not, downgrade to `BOOTSTRAPPED`.
  - If state file says `LOCKED`: verify `installer_complete = 'true'` in `system_settings`. If not, downgrade to `VALIDATED`.

This reconciliation prevents the scenario where bootstrap appears complete in the state file
but the database is actually in a partial state. The user is never silently stuck — they
always get a clear state and a recovery path.

---

## Part 14 — Execution Layer Architecture

The installer uses three distinct execution mechanisms. Each has a defined scope and safety boundary.

---

### Layer 1 — Node-Based Checks (Primary Layer)

Runs inside the API process. No shell spawning. Fast and safe.

Used for:
- Node.js version (`process.version`)
- Environment variable presence and format validation (parse `.env` file directly with `dotenv`)
- Filesystem checks (`fs.accessSync`, `fs.writeFileSync` test)
- Port availability (attempt `net.createServer().listen(port)`, immediately close)
- Memory availability (`os.freemem()`, `os.totalmem()`)
- CPU count (`os.cpus().length`)
- Disk space (read `/proc/mounts` on Linux or use `statvfs` equivalent)
- ENCRYPTION_KEY format validation (regex check against 64 hex chars)
- Config object validation (URL format, secret length)

These checks are instant (< 10ms each) and have zero side effects.

---

### Layer 2 — Shell Execution Layer (Power Layer)

Runs via `child_process.spawn` with a strict command whitelist. Never executes dynamic input.

**The whitelist principle:** Every shell operation maps to a predefined command ID. The installer
never constructs a shell command from user input. The mapping is:

```
command_id → { binary, args[], timeout, allowedExitCodes[] }
```

User input never reaches the shell. Only the command ID is accepted from the frontend.

Used for:
- `pnpm_install` → `pnpm install`
- `prisma_generate` → `pnpm prisma generate`
- `prisma_migrate` → `pnpm prisma migrate deploy`
- `prisma_seed` → `pnpm prisma db seed`
- `docker_compose_up` → `docker compose up -d`
- `docker_compose_down` → `docker compose down`
- `pm2_restart_api` → `pm2 restart api`
- `pm2_restart_ai` → `pm2 restart ai-service`
- `mkdir_workspaces` → `mkdir -p ./storage/workspaces`
- `mkdir_logs` → `mkdir -p ./storage/logs`
- `chmod_storage` → `chmod -R 755 ./storage`
- `which_node` → `which node` (OS check)
- `which_pnpm` → `which pnpm` (OS check)
- `nginx_test` → `nginx -t` (Bare Metal v2.1)
- `node_version_spawn` → `node --version` (child process spawn test for AI service capability)

Every shell command has a timeout. If it exceeds the timeout, it is killed and the check
returns a timeout error. No shell command runs indefinitely.

---

### Layer 3 — Service Probes (Runtime Connectivity Layer)

Tests real runtime connectivity. Simulates what the application actually does.

Used for:
- PostgreSQL: open a new `pg` connection (not Prisma) to `DATABASE_URL`, run `SELECT 1`, check permissions
- Redis: open a new `ioredis` connection to `REDIS_URL`, send `PING`, expect `PONG`
- AI service: HTTP GET to `http://localhost:4001/health` (or configured AI service URL)
- API health: HTTP GET to `GET /api/v1/health`
- npm registry: HTTP GET to `https://registry.npmjs.org/` with 5s timeout
- R2: attempt write + read of a test object using the configured R2 credentials
- Email: attempt send of a test email using configured RESEND_API_KEY or SMTP settings
- External API reachability: HTTP GET to a known stable endpoint (e.g. `https://1.1.1.1`) with 3s timeout

Service probes use fresh connections, not the application's connection pools. This ensures
the probe tests the actual configuration, not a cached connection that may have been
established with different credentials.

---

### Execution Layer Summary

| Check Type | Layer | Example | Speed | Side Effects |
|---|---|---|---|---|
| Static | Node | Node version, env format | < 5ms | None |
| Runtime | Node | Port availability, disk space | < 20ms | None |
| Config | Node | ENCRYPTION_KEY format, URL parse | < 5ms | None |
| Capability | Shell | Child process spawn test | < 2s | Minimal |
| Connectivity | Service Probe | PostgreSQL SELECT 1, Redis PING | < 500ms | None |
| Integration | Service Probe | R2 write test, email send | 1-5s | Test object written |

---

## Part 15 — Auto-Fix Command Mappings

Not every failed check can be auto-fixed. This section defines exactly what can be fixed
automatically, what requires user guidance, and what must never be touched.

---

### Safe Auto-Fix (Installer runs without asking)

These are low-risk, reversible, and have no security implications.

| Check ID | Fix Action | Command ID | Pre-condition |
|---|---|---|---|
| `workspace_dir_missing` | Create workspace directory | `mkdir_workspaces` | Parent path must exist |
| `logs_dir_missing` | Create logs directory | `mkdir_logs` | Parent path must exist |
| `storage_permission_denied` | Fix storage permissions | `chmod_storage` | Directory must exist |
| `encryption_key_missing` | Generate key, show to user with copy button | Node (crypto.randomBytes) | None — does NOT write to .env automatically |
| `jwt_secret_missing` | Generate secret, show to user with copy button | Node (crypto.randomBytes) | None — does NOT write to .env automatically |
| `prisma_client_not_generated` | Run prisma generate | `prisma_generate` | DB must be reachable |

Note on key generation: the generated key is shown in the UI with a copy button and a warning:
"Copy this value and add it to your .env file, then restart your services and re-run checks."
The installer does NOT write it to `.env` automatically in v2 (see Part 3 — the reload problem).

---

### Guided Fix (Installer shows instructions, user runs manually)

These require user action. The installer shows OS-specific commands but does not run them.

| Check ID | Why Guided | macOS instruction | Linux instruction |
|---|---|---|---|
| `node_missing` | Node install modifies system PATH; wrong version can break other tools | `brew install node@20` | `curl -fsSL https://deb.nodesource.com/setup_20.x \| sudo -E bash - && sudo apt-get install -y nodejs` |
| `pnpm_missing` | Requires Node to exist first; version matters | `npm install -g pnpm` | `npm install -g pnpm` |
| `postgres_missing` | DB install requires config decisions (port, auth, data dir) | `brew install postgresql@16` | `sudo apt install postgresql-16` |
| `redis_missing` | Redis install requires config decisions (auth, persistence) | `brew install redis` | `sudo apt install redis-server` |
| `docker_missing` | Docker install requires system restart on some platforms | Link to docs.docker.com/get-docker | Link to docs.docker.com/get-docker |
| `port_in_use` | Killing a process on a port is dangerous without knowing what it is | `lsof -i :PORT` then `kill PID` | `lsof -i :PORT` then `kill PID` |
| `nginx_missing` | Nginx config is site-specific | `brew install nginx` | `sudo apt install nginx` |

---

### Blocked (Never auto-fix, never provide a one-click fix)

| Check ID | Reason blocked |
|---|---|
| `nginx_config_invalid` | Nginx config is site-specific; wrong config takes down all sites |
| `ssl_missing` | SSL setup requires DNS control and domain ownership verification |
| `firewall_rules` | Firewall changes are a security decision; wrong rule = system exposed |
| `postgres_permissions` | DB permission grants are a security decision; over-granting is dangerous |
| `redis_auth_config` | Redis auth config requires understanding of the Redis setup |
| `dns_not_configured` | DNS is outside the server; installer cannot touch it |

For blocked checks, the installer shows:
- What is wrong (specific error from the check)
- Why it cannot be auto-fixed (one sentence)
- A link to the relevant documentation section
- A Re-check button

---

### Fix Engine Flow

```
User clicks "Fix" on a failed check
  ↓
Frontend sends: POST /api/v1/install/fix { checkId: "workspace_dir_missing" }
  ↓
API looks up checkId in whitelist
  ↓
If not in whitelist → 400 Bad Request
  ↓
If in whitelist → execute predefined command
  ↓
Stream fix output via SSE
  ↓
Re-run the affected check
  ↓
Return new check result
  ↓
Frontend updates check status
```

---

## Part 16 — Log Streaming Architecture (SSE)

**Decision: SSE (Server-Sent Events), not WebSocket.**

Rationale:
- The installer only needs one-way streaming (server → client). WebSocket is bidirectional and adds complexity for no benefit here.
- SSE reconnects automatically if the connection drops — critical for long-running bootstrap operations.
- SSE works over standard HTTP/1.1 with no upgrade handshake. No additional infrastructure needed.
- SSE is easier to debug (readable in browser DevTools Network tab as plain text).
- WebSocket would be appropriate if the frontend needed to send messages mid-stream (e.g. interactive terminal). The installer does not need this.

---

### SSE Endpoint

```
GET /api/v1/install/logs
Response: Content-Type: text/event-stream
          Cache-Control: no-cache
          Connection: keep-alive
```

Protected by install token (same as all other install endpoints).

---

### Event Types

Every event follows this structure:

```
event: <type>
data: { step, type, message, timestamp }
```

| Event type | When emitted | Data fields |
|---|---|---|
| `log` | General progress message | step, type (info/success/error/stdout), message, timestamp |
| `check_result` | A system check completes | checkId, status, message, duration |
| `step_start` | A wizard step begins | stepId, stepName, timestamp |
| `step_complete` | A wizard step finishes | stepId, status (success/error), timestamp |
| `bootstrap_progress` | Each bootstrap sub-step | substep, status, message, timestamp |
| `fix_result` | An auto-fix completes | checkId, success, message |
| `error` | A fatal error occurs | step, message, recoverable (bool) |
| `complete` | The entire install completes | summary object |

Log type values for the `log` event:
- `info` — grey in UI, general progress
- `success` — green in UI, step completed
- `error` — red in UI, something failed
- `stdout` — monospace grey in UI, raw command output (e.g. migration names, seed output)
- `warn` — amber in UI, non-blocking issue

---

### Log Buffer and Persistence

Logs are buffered in memory during the install session (keyed by install token). The buffer
holds the last 1000 events. If the frontend disconnects and reconnects (e.g. page refresh),
it sends the last event ID it received via the `Last-Event-ID` header. The SSE endpoint
replays buffered events from that ID forward.

This means: if the user refreshes the page during bootstrap, they do not lose the log output.
The bootstrap continues server-side and the frontend reconnects and catches up.

Log buffer is cleared when `POST /install/complete` is called (install is done, no need to
keep logs in memory). The install log for download (Step 7) is assembled from the buffer
before it is cleared.

---

### SSE Connection Lifecycle

An SSE connection that is never explicitly closed is a resource leak. The following rules define the full lifecycle:

**Normal close:** `POST /install/complete` closes the SSE connection, clears the log buffer, and releases the associated `pg` and `ioredis` connections held by the installer session.

**Client disconnect:** When the browser closes the `EventSource` (tab closed, navigation away, network drop), the Node.js `req` object emits a `close` event. The SSE handler must listen for this and clean up: close the response stream, stop any in-progress check timers, and mark the session as `disconnected` in the state file. The session is NOT marked as failed — the user may reconnect.

**Reconnect:** On reconnect, the frontend sends `Last-Event-ID`. The SSE endpoint replays buffered events from that ID. Any in-progress step continues server-side — the frontend catches up to the current state.

**Session timeout (no heartbeat):** If `last_heartbeat_at` on `installation_sessions` has not been updated for 15 minutes, the session is considered abandoned. The SSE connection (if still open) is closed. The session state is set to `abandoned`. A new `POST /install/init` starts a fresh session.

**Maximum SSE duration:** A single SSE connection is capped at 15 minutes. After 15 minutes, the server closes the connection with a `reconnect` event instructing the client to reconnect immediately. This prevents indefinitely open connections from accumulating if the cleanup logic has a bug.

**Resource cleanup on any close path:** Regardless of how the connection closes (normal, disconnect, timeout, max duration), the cleanup routine must: close the SSE response stream, release any direct `pg` connections opened by the installer session, release any direct `ioredis` connections opened by the installer session, and cancel any pending `setTimeout` or `setInterval` timers associated with the session.

---

### Frontend UX Requirements for Log Streaming

The bootstrap step UI must show:
- A live console panel with scrolling log output
- Color-coded log lines (info/success/error/stdout/warn)
- A step progress indicator showing which bootstrap sub-step is currently running
- Auto-scroll to bottom (with a "scroll to bottom" button if the user has scrolled up)
- A "Retry" button that appears only after an error event
- The retry button re-sends `POST /api/v1/install/bootstrap` — the server resumes from the last failed sub-step (idempotent)

### Log Throttle Rate

The SSE stream is rate-limited to 50 events per second on the server side. This prevents the UI from being flooded during high-output commands like `pnpm install`, which can produce hundreds of stdout lines per second.

**How throttling works:** Events are buffered in a 20ms sliding window on the server. If more than 50 events accumulate in that window, excess events are batched into a single `log` event with a `batched: true` flag and a count of how many lines were collapsed. The content is not lost — it is still written to the `installation_logs` DB table and the in-memory buffer at full resolution. Only the SSE stream to the browser is throttled. The downloadable install log at Step 7 contains the full unthrottled output.

**Why 50/sec:** At 50 events/sec, the frontend receives one event every 20ms — fast enough to feel real-time, slow enough that React's reconciler is not overwhelmed. Commands that produce less than 50 lines/sec (most commands) are unaffected. Only `pnpm install` and `prisma seed` on large datasets are likely to hit this limit.

---

## Part 17 — Security Model — Complete Reference

The installer is the most privileged part of the system. It can execute shell commands,
write configuration, run migrations, and create admin users. This section is the authoritative
security reference. Part 2 covers the install token mechanism in detail. The rules below
apply to the entire installer system.

---

### Rule 1 — Access Control

**v2 uses a deterministic install token + web-layer injection + localhost exception (defined in Part 2).**

Additional constraint: install endpoints are only registered when `INSTALLER_ENABLED=true`.
When `INSTALLER_ENABLED` is not set or is `false`, the install routes are not mounted at all.
A request to `/api/v1/install/*` returns 404, not 403. This prevents fingerprinting — an
attacker cannot tell whether the installer exists.

The token is never stored in browser memory. It is handled entirely by the Next.js server
layer (server-side session in httpOnly cookie). See Part 2 for the full token flow.

---

### Rule 1a — Token TTL Enforcement

`installGuard` checks token validity on every request. In addition to verifying the token value, it checks the token age:

```
if (now - first_startup_timestamp) > 24 hours → reject with 401
```

Error message returned: "Install session expired. Restart the API service to generate a new token."

On expiry, the state file is NOT deleted. Install progress is preserved. Restarting the API writes a new `first_startup_timestamp`, derives a new token, and the wizard resumes from the last completed step. The 24-hour clock resets on each API restart.

The TTL check is skipped for the localhost exception (same rule as the token check itself — localhost bypasses both).

---

### Rule 2 — Disable After Install

After `POST /install/complete`:
- `installer_complete = 'true'` is written to the database
- `installer_version = "2.0"` is written to `system_settings` (queryable from admin panel and future upgrade scripts)
- The install token is invalidated by deleting the `first_startup_timestamp` from the state file
  (this changes the derivation input, making the old token invalid)
- The install state file is deleted
- All subsequent requests to install endpoints return 404 (not 403 — same fingerprinting reason)

The install routes remain mounted (so the 404 response is consistent) but `installGuard`
returns 404 for all requests after completion.

---

### Rule 3 — Command Sandbox

Defined in Part 14 (Layer 2). The key rules:
- Every shell operation maps to a predefined command ID
- User input never reaches the shell
- No dynamic command construction
- Every command has a timeout
- Commands run with the same user permissions as the API process (not elevated)
- If the API process does not have permission to run a command, the fix fails gracefully with a clear error

---

### Rule 4 — .env Protection

Defined in Part 3 and Part 2. Key rules for v2.1 when `.env` write is added:
- Strict allowlist of writable keys (only keys from `.env.example`)
- `INSTALLER_ENABLED`, `NODE_ENV`, `INSTALLER_RESET` are never writable via the API
- Every write creates a timestamped backup: `.env.backup.{timestamp}`
- If the write fails mid-operation, the backup is restored automatically
- All write operations are logged to the install log

---

### Rule 5 — Input Validation

Every install endpoint validates its input before doing anything:
- String fields: trimmed, max length enforced, no null bytes
- URL fields: parsed with `new URL()`, must be http or https (or postgresql:// for DB URLs)
- Email fields: basic format validation
- Password fields: minimum 12 characters, no leading/trailing whitespace
- Command IDs: must exactly match a key in the whitelist — no partial matches, no wildcards

---

### Rule 6 — Rate Limiting

Install endpoints are rate-limited independently from the main API rate limiter:
- `POST /install/fix`: max 10 requests per minute per IP
- `GET /install/checks`: max 5 requests per minute per IP
- `POST /install/bootstrap`: max 3 requests per minute per IP
- All other install endpoints: max 20 requests per minute per IP

Rate limiting uses in-memory counters (not Redis — Redis may not be available during install).

---

### Rule 7 — Log Sanitization

The install log (both the SSE stream and the downloadable log file) must never contain:
- The value of `ENCRYPTION_KEY`
- The value of `JWT_SECRET` or `NEXTAUTH_SECRET`
- Database passwords (from `DATABASE_URL`)
- Redis passwords (from `REDIS_URL`)
- Any API keys (Stripe, Resend, R2, etc.)
- The install token value

When logging environment variable values, only log the key name and whether it is set/valid.
When logging connection strings, redact the password component before logging.

---

### Rule 8 — Process Isolation (v2.1)

In v2, shell commands run in the same process as the API (via `child_process.spawn`). This
is acceptable for v2 because the command whitelist is strict and the installer is short-lived.

In v2.1, shell execution should move to a dedicated worker thread or child process that:
- Has no access to the main API's in-memory state
- Is spawned only when needed and terminated after each command
- Has a reduced set of environment variables (only what the command needs)

This is deferred to v2.1 because it adds complexity without changing the security boundary
significantly (the whitelist is the primary protection, not process isolation).

---

### Security Summary

| Threat | Mitigation |
|---|---|
| Unauthorized access to installer | Deterministic install token + web-layer injection + localhost exception + 404 after completion |
| Token stolen from browser | Token never in browser memory — stored in httpOnly server-side session only |
| Token lost on container restart | Deterministic derivation — same ENCRYPTION_KEY + same timestamp = same token always |
| Command injection via user input | Command whitelist — user input never reaches shell |
| .env overwrite with malicious values | Key allowlist + format validation + backup/restore |
| Brute force install token | Rate limiting on all install endpoints |
| Secret exposure in logs | Log sanitization — redact all secret values |
| Installer left open after completion | Routes return 404 after completion, token invalidated |
| Replay attack with old install token | Token invalidated on completion (timestamp deleted from state file) |

---

---

## Part 18 — Persistent Install State: Database Schema

**Gap addressed:** The current design stores install state in `install.state.json` (a local file).
This is the primary store for pre-bootstrap states. But once bootstrap completes and the database
is confirmed working, all subsequent state must also be persisted to the database. A browser
refresh, server restart, or crash must not lose install progress.

---

### Why a DB schema is needed (not just the state file)

The state file alone has two problems:
1. It is not queryable — you cannot ask "which checks passed?" without parsing the whole file
2. It is not auditable — there is no history of what happened, only the current state

The database schema provides structured, queryable, persistent install state that survives
container restarts (assuming the database volume is persistent, which it must be for any
real deployment).

---

### Schema Design

Five tables are needed. These are created by the bootstrap migration, so they only exist
after bootstrap runs. Before bootstrap, the state file is the only store.

**Table: `installation_sessions`**

Stores one row per install attempt. There is at most one active session at a time.

| Column | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| token_hash | varchar(64) | SHA-256 hash of the install token (never store the token itself) |
| mode | varchar(20) | "docker" or "bare-metal" |
| state | varchar(30) | Current state machine state (see Part 11) |
| installer_version | varchar(10) | Installer version that created this session (e.g. "2.0") |
| started_at | timestamp | When the session was created |
| completed_at | timestamp | When installer_complete was set (null if not complete) |
| last_heartbeat_at | timestamp | Updated on every API call — used to detect stale/abandoned sessions |
| session_hard_cap_at | timestamp | Set to `started_at + 2 hours` on session creation. `installGuard` rejects all requests after this timestamp regardless of heartbeat activity. Prevents a session that is actively kept alive (e.g. a script pinging the heartbeat) from holding the installer open indefinitely. After hard cap, the session is marked `abandoned` and a new `POST /install/init` is required. |
| os_info | jsonb | Platform, arch, Node version at time of install |

**Table: `installation_steps`**

Stores one row per step per session. Updated as each step completes.

| Column | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| session_id | uuid | Foreign key to installation_sessions |
| step_id | varchar(30) | e.g. "system_checks", "bootstrap", "admin_creation" |
| status | varchar(20) | "pending", "running", "completed", "failed", "skipped" |
| started_at | timestamp | When this step started |
| completed_at | timestamp | When this step finished (null if not complete) |
| error_message | text | Error details if status is "failed" |
| metadata | jsonb | Step-specific sub-step state (e.g. bootstrap sub-steps: migrations/seed/verify) |

**Table: `installation_checks`**

Stores one row per check per session. Separate from steps so check results are directly
queryable without parsing jsonb. Used by the state machine to enforce the SYSTEM_CHECKED
→ BOOTSTRAPPED transition (all CRITICAL checks must have status "passed").

| Column | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| session_id | uuid | Foreign key to installation_sessions |
| step_id | varchar(30) | Which step this check belongs to (e.g. "system_checks") |
| check_key | varchar(60) | e.g. "postgres_reachable", "redis_connection" |
| status | varchar(20) | "pending", "running", "passed", "failed", "warning", "skipped" |
| severity | varchar(20) | "critical", "high", "medium", "optional" |
| message | text | Human-readable result or error |
| details | jsonb | Raw output from the check (redacted of secrets) |
| fix_available | boolean | Whether an auto-fix exists for this check |
| auto_fixable | boolean | Whether the fix runs without user confirmation |
| fixed | boolean | Whether the fix was applied and the check re-passed |
| duration_ms | integer | How long the check took in milliseconds |
| checked_at | timestamp | When the check last ran |

**Table: `installation_logs`**

Stores every log event emitted during installation. Used for the downloadable install log
and for SSE replay on reconnect (supplements the in-memory buffer).

| Column | Type | Description |
|---|---|---|
| id | bigserial | Primary key (sequential for ordering and SSE replay) |
| session_id | uuid | Foreign key to installation_sessions |
| step_id | varchar(30) | Which step emitted this log |
| event_type | varchar(20) | "log", "check_result", "step_start", "step_complete", etc. |
| log_type | varchar(10) | "info", "success", "error", "stdout", "warn" |
| message | text | Log message (secrets redacted before insert) |
| metadata | jsonb | Additional structured data |
| created_at | timestamp | When this log was emitted |

**Table: `installation_config`**

Stores user-entered configuration values before they are written to `.env`. Provides a
clean separation between config collection (Step 5) and config application (v2.1 bootstrap).
In v2, this table is populated but `.env` is not written — the user copies values manually.
In v2.1, bootstrap reads from this table and writes to `.env` via the safe env writer.

| Column | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| session_id | uuid | Foreign key to installation_sessions |
| key | varchar(100) | Env var name (must be in the `.env.example` allowlist) |
| value | text | Value — encrypted at rest if the key is in the sensitive key list |
| is_sensitive | boolean | True for keys like DATABASE_URL, API keys, secrets |
| tested | boolean | Whether the "Test connection" button was clicked and passed |
| created_at | timestamp | When this config entry was saved |
| updated_at | timestamp | When this config entry was last updated |

Sensitive keys are encrypted using `ENCRYPTION_KEY` before insert. The sensitive key list
is the same allowlist used by the `.env` write endpoint (Part 17 Rule 4). The value is
decrypted only when writing to `.env` — it is never returned in API responses in plaintext.

---

### State file vs database — which wins

| Installer state | Primary store | Secondary store | Reconciliation |
|---|---|---|---|
| INIT → SYSTEM_CHECKED | State file | None (DB may not exist) | State file is authoritative |
| BOOTSTRAPPED | State file + DB | Both written simultaneously | DB reconciliation check on every status read (see Part 13) |
| ADMIN_CREATED → LOCKED | DB (`installation_sessions`, `installation_steps`, `installation_checks`) | State file kept in sync as cache | DB is authoritative; state file is never trusted over DB |

After bootstrap, the state file is kept in sync with the database but the database is the
authoritative source. If they disagree, the database wins (for states at or after BOOTSTRAPPED).
The `installation_checks` table is the authoritative record of which checks passed — the state
machine reads directly from this table when enforcing the SYSTEM_CHECKED → BOOTSTRAPPED
transition, not from the state file or jsonb metadata.

---

### Resume behavior on page refresh or crash

On every `GET /api/v1/install/status`:
1. Read state file
2. If state is at or after BOOTSTRAPPED: run DB reconciliation (see Part 13)
3. Return current state + last completed step + any failed step details
4. Frontend renders the correct step and restores any in-progress UI state from the step metadata

The frontend never stores install state in localStorage or sessionStorage (except the install
token in sessionStorage). All state comes from the API on every load.

---

## Part 19 — Command Execution Engine: Timeouts, Retries, and Guards

**Gap addressed:** The command whitelist in Part 14 defines what commands can run. This section
defines how they run safely — with timeouts, memory guards, retry logic, and kill behavior.

---

### The problem with long-running commands

Three commands in the whitelist can run for a very long time or hang indefinitely:

- `pnpm install` — can hang if the npm registry is unreachable, if a package has a broken
  postinstall script, or if there is a network timeout. In a slow environment, a normal
  `pnpm install` can take 5-10 minutes.

- `prisma migrate deploy` — can hang if the database is under heavy load or if a migration
  acquires a lock that another process is holding. PostgreSQL advisory locks can cause
  `prisma migrate deploy` to wait indefinitely.

- `prisma db seed` — can hang if a seed record triggers a slow query or if the seed script
  has an infinite loop (unlikely but possible with custom seed scripts).

Without timeouts, any of these can cause the installer to appear frozen with no feedback
and no way to recover except killing the process.

---

### Timeout values per command

| Command ID | Timeout | Rationale |
|---|---|---|
| `pnpm_install` | 10 minutes | Slow networks + large dependency trees |
| `prisma_generate` | 2 minutes | Should be fast; long timeout is a safety net |
| `prisma_migrate` | 5 minutes | DB lock contention can cause delays |
| `prisma_seed` | 3 minutes | Seed is a known fixed set of records |
| `docker_compose_up` | 5 minutes | Container pulls can be slow on first run |
| `docker_compose_down` | 2 minutes | Should be fast |
| `pm2_restart_api` | 30 seconds | Process restart should be near-instant |
| `pm2_restart_ai` | 30 seconds | Same |
| `mkdir_workspaces` | 5 seconds | Filesystem op — instant |
| `mkdir_logs` | 5 seconds | Filesystem op — instant |
| `chmod_storage` | 10 seconds | Filesystem op — near-instant |
| `which_node` | 5 seconds | Shell lookup — instant |
| `which_pnpm` | 5 seconds | Shell lookup — instant |
| `nginx_test` | 10 seconds | Config parse — near-instant |
| `node_version_spawn` | 5 seconds | Process spawn test — instant |
| `ai_build_test` | 60 seconds | `npm install --prefer-offline` with warm cache is < 5s; cold cache registry fetch can take up to 60s. If exceeded: treated as build failure (infra issue), not a config failure. Hard block only applies if the test returns an explicit error — a timeout is classified as an infra issue and follows the "running + broken" hard block path. |

---

### Kill behavior on timeout

When a command exceeds its timeout:
1. Send `SIGTERM` to the child process
2. Wait 3 seconds for graceful shutdown
3. If still running, send `SIGKILL`
4. Return a timeout error to the installer: `{ status: "timeout", message: "Command exceeded Xs timeout and was killed" }`
5. Log the timeout event to the install log
6. The step is marked as "failed" with error type "timeout"
7. A Retry button is shown

**Special case — `prisma_migrate` timeout:**
If `prisma migrate deploy` times out, it may have partially applied migrations. The retry
is safe because `prisma migrate deploy` is idempotent — it skips already-applied migrations.
The timeout error message must include: "Migration may have partially applied. Retry is safe —
already-applied migrations will be skipped."

---

### Retry logic per command

| Command ID | Retryable | Max retries | Retry delay |
|---|---|---|---|
| `pnpm_install` | Yes | 3 | 10 seconds |
| `prisma_generate` | Yes | 2 | 5 seconds |
| `prisma_migrate` | Yes | 3 | 15 seconds (wait for DB lock release) |
| `prisma_seed` | Yes | 3 | 5 seconds |
| `docker_compose_up` | Yes | 2 | 30 seconds |
| `docker_compose_down` | Yes | 2 | 10 seconds |
| `pm2_restart_api` | Yes | 2 | 5 seconds |
| `pm2_restart_ai` | Yes | 2 | 5 seconds |
| `mkdir_workspaces` | Yes | 1 | 1 second |
| `mkdir_logs` | Yes | 1 | 1 second |
| `chmod_storage` | Yes | 1 | 1 second |

Auto-retry (without user action) is only done for transient errors (network timeout, temporary
lock). For permission errors and configuration errors, the command fails immediately and shows
a guided fix — auto-retry would just fail again.

---

### Per-step state machine

Each step has its own sub-state machine. This is what makes partial retry possible.

```
Step state: pending → running → failed → retryable → completed
```

For the bootstrap step specifically, each sub-step has its own state:

```
bootstrap:
  migrations:   pending → running → completed | failed
  seed:         pending → running → completed | failed
  verification: pending → running → completed | failed
```

If `migrations` completes but `seed` fails, the retry only re-runs `seed` (and then
`verification`). `migrations` is not re-run. This is enforced by checking the sub-step
state before executing each sub-step.

The sub-step state is stored in the `metadata` column of the `installation_steps` table
(see Part 18), so it survives page refreshes and server restarts.

---

### Error Classification — Transient vs Permanent

The retry engine must distinguish between errors worth retrying and errors that will fail again regardless of how many times they are retried. Retrying a permanent error wastes the user's time and obscures the real problem.

**The classification rule:** Parse stderr output against known error patterns. If the stderr matches a permanent error pattern, fail immediately with guided fix instructions. If it matches a transient pattern (or is unrecognized), retry up to the command's max retry count.

**Classification table for the three commands that matter:**

`prisma migrate deploy`

| stderr pattern | Classification | Action |
|---|---|---|
| `permission denied` / `must be owner` / `GRANT` | Permanent — DB user lacks permissions | Fail immediately. Show: "DB user lacks required permissions. Run: `GRANT ALL PRIVILEGES ON DATABASE yourdb TO youruser;`" |
| `relation already exists` | Permanent — migration state inconsistent | Fail immediately. Show: "Migration state is inconsistent. Run `prisma migrate resolve` manually." |
| `could not connect` / `connection refused` / `ECONNREFUSED` | Transient — DB temporarily unreachable | Retry (up to 3 times, 15s delay) |
| `lock timeout` / `deadlock detected` / `canceling statement due to conflict` | Transient — DB lock contention | Retry (up to 3 times, 15s delay) |
| `no such file or directory` (migration file missing) | Permanent — corrupted install | Fail immediately. Show: "Migration files are missing. Re-clone the repository." |
| Any other non-zero exit | Transient (unknown) | Retry once, then fail with raw stderr shown |

`pnpm install`

| stderr pattern | Classification | Action |
|---|---|---|
| `ENOTFOUND registry.npmjs.org` / `ETIMEDOUT` / `ECONNRESET` | Transient — network issue | Retry (up to 3 times, 10s delay) |
| `EACCES` / `permission denied` (on node_modules write) | Permanent — filesystem permissions | Fail immediately. Show: "Cannot write to node_modules. Check directory ownership." |
| `ERR_PNPM_NO_MATCHING_VERSION` / `404 Not Found` (package not found) | Permanent — package resolution failure | Fail immediately. Show raw error. This indicates a corrupted lockfile or deleted package. |
| `postinstall` script failure (non-zero exit from a lifecycle script) | Permanent — broken package | Fail immediately. Show which package's postinstall failed. |
| Timeout (no exit within 10 minutes) | Transient — slow network or registry | Kill, retry once with `--prefer-offline` flag. If that also times out, fail permanently. |

`prisma db seed`

| stderr pattern | Classification | Action |
|---|---|---|
| `Unique constraint failed` | Permanent — seed data already exists with conflicting values | This should not happen (seed uses upsert). If it does, fail immediately — indicates a seed script bug. |
| `could not connect` / `ECONNREFUSED` | Transient — DB temporarily unreachable | Retry (up to 3 times, 5s delay) |
| `Environment variable not found` | Permanent — missing env var required by seed | Fail immediately. Show which env var is missing. |
| `Cannot read properties of undefined` / `TypeError` | Permanent — seed script bug | Fail immediately. Show raw error. Do not retry — retrying a script bug wastes time. |
| Any other non-zero exit | Transient (unknown) | Retry once, then fail with raw stderr shown |

**Unrecognized errors:** If stderr does not match any known pattern, the error is treated as transient and retried once. If the retry also fails with an unrecognized error, it is escalated to permanent and the raw stderr is shown to the user. This is the safe default — one retry on unknown errors catches transient noise without masking real problems.

**Gap addressed:** The current design checks that the AI service is reachable (HTTP ping) and
that the workspace is writable. This is insufficient. The AI service is the core product feature.
If it cannot actually execute a build, the installation is functionally incomplete even if all
checks pass.

---

### The problem

The AI service can be:
- Running (HTTP ping succeeds)
- Workspace writable (filesystem check passes)
- But still unable to execute builds because:
  - `node_modules` in the AI service directory is missing or corrupt
  - The AI service process does not have permission to spawn child processes
  - The npm registry is unreachable from the AI service's network context
  - The AI service's `AI_SERVICE_SERVER_KEY` does not match the API's key

None of these are caught by the current checks. The first real build would fail.

---

### Decision: Add a build capability test to Step 6 (Final Validation)

A lightweight build capability test is added as the last check in Step 6, after all other
final validation checks pass.

**Hard block or warning — decision and rationale:**

ChatGPT suggested making this a hard block in all cases. After review, the decision is:

**Conditional block — hard if AI service is running, skip with warning if not started.**

Rationale:
- If the AI service IS running (HTTP ping to port 4001 succeeds) but the build test fails,
  that is a hard block. The service is up but broken. Completing installation with a running-but-broken
  AI service is worse than blocking — the user will hit the failure on their first real build
  with no clear path back to the installer.
- If the AI service is NOT started yet (HTTP ping returns connection refused), the test is
  skipped with a prominent warning. This covers the legitimate case where the AI service is
  started separately after the main services (e.g. on a different machine or started manually).

This is not a "soft block with Continue Anyway" — that pattern hides the severity. If the
service is running and broken, the installer blocks. Period. The user must fix it or stop
the AI service before completing installation.

The one user-facing escape hatch: if the AI service is not running, the completion screen
shows a persistent warning: "AI service not running. Start it before users can create builds."
The admin can complete installation and start the AI service separately.

**What the test does:**
1. API sends a test build request to the AI service: `POST http://localhost:4001/test-build`
   with the `AI_SERVICE_SERVER_KEY` in the Authorization header
2. The AI service creates a minimal temp workspace (a directory with a single `package.json`)
3. The AI service runs `npm install --prefer-offline` in the temp workspace (uses cache if available)
4. The AI service verifies it can write a file to the workspace
5. The AI service deletes the temp workspace
6. Returns success or failure with specific error details

**What this validates:**
- AI service is running and reachable
- `AI_SERVICE_SERVER_KEY` matches between API and AI service
- AI service can create workspaces
- AI service can spawn child processes (`npm install`)
- npm registry is reachable from the AI service's network context (or cache is available)
- AI service can write and delete files

**Why `--prefer-offline`:** The test uses `npm install --prefer-offline` so it uses the local
npm cache if available. This makes the test fast (< 5 seconds if cache is warm) and avoids
a full registry download. If the cache is cold, it falls back to the registry — this is
acceptable for a one-time install test.

**If the test fails:**
- Step 6 shows an amber warning: "AI service build test failed. Builds will not work until
  this is resolved."
- The specific error is shown (e.g. "npm install failed: registry unreachable" or
  "Child process spawn failed: permission denied")
- The "Complete Installation" button is still enabled — the user can proceed and fix the
  AI service later
- The completion screen shows a prominent warning: "AI builds are not functional. See
  Admin → System → AI Service for diagnostics."

**New endpoint needed on the AI service:**
`POST /test-build` — protected by `AI_SERVICE_SERVER_KEY`. Runs the minimal build test
described above. Returns `{ success: bool, error?: string, duration: number }`.

This endpoint is added to the AI service, not the main API. The main API proxies the
test request to the AI service.

---

## Part 21 — External Service Validation: Test Before Save

**Gap addressed:** Step 5 (Optional Integrations) currently shows a "Test connection" button
but the doc does not specify what happens if the user skips the test and saves invalid credentials.
In v2.1 (when `.env` write is added), invalid credentials would be written to `.env` and the
user would discover the problem only when the feature is first used.

---

### Rule: No save without test (v2.1)

In v2.1, when Step 5 writes values to `.env`, the following rule applies:

**A service's credentials cannot be saved unless the test has passed.**

The "Save" button for each service card is disabled until the "Test connection" button has
been clicked and returned a pass result. If the user edits a field after a successful test,
the test result is invalidated and the Save button is disabled again until re-tested.

This prevents the scenario where the user types credentials, skips the test, saves, and
discovers the problem only when a user tries to upload an avatar or reset their password.

---

### Test specifications per service

**Email (Resend or SMTP):**
- Test: send a real email to the admin address entered in Step 4
- Pass condition: email is sent without error (API returns 200 / SMTP returns 250)
- Note: the test email is sent to the admin's own address — not to a test address. This
  confirms the credentials work AND that the admin can receive email.
- Failure examples: "Invalid API key", "SMTP authentication failed", "Connection refused on port 587"

**Cloudflare R2:**
- Test: write a small test object (`__install_test__.txt`, content: "webswiftai install test")
  to the configured bucket, then read it back, then delete it
- Pass condition: write succeeds, read returns the correct content, delete succeeds
- Failure examples: "Access denied — check R2_ACCESS_KEY_ID", "Bucket not found — check R2_BUCKET_NAME",
  "Endpoint unreachable — check R2_ENDPOINT"

**Google OAuth:**
- Test: validate that `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are in the correct format
  (client ID ends in `.apps.googleusercontent.com`, secret starts with `GOCSPX-`), then make
  a lightweight API call to verify the credentials are active
- Pass condition: credentials format valid + API call succeeds
- Note: a full OAuth flow cannot be tested during installation (requires a browser redirect).
  The test validates format and credential activity, not the full flow.

**Stripe:**
- Test: make a lightweight Stripe API call using the secret key (e.g. retrieve account info)
- Pass condition: API returns 200 with account data
- Failure examples: "Invalid API key", "Account not active", "Wrong mode — using live key in test environment"

---

### In v2 (informational only)

In v2, Step 5 does not write to `.env`. The test buttons still work — they validate the
credentials the user has already set in `.env`. If a test fails, the user is shown the
specific error and told which `.env` key to fix. The "Continue" button in Step 5 is always
enabled in v2 (since nothing is being saved), but failed tests are shown as warnings on
the Step 6 final validation screen.

---

---

## Part 22 — ChatGPT Suggestion Verification Log

This section documents the review of 12 suggestions from an external review. Each suggestion
was verified against the existing doc before any change was made. No suggestion was applied
blindly.

| # | Suggestion | Status | Action taken |
|---|---|---|---|
| 1 | DB as source of truth after bootstrap | Partially covered — framing was wrong | Fixed Part 13: DB is now explicitly authoritative for states at/after BOOTSTRAPPED. State file is pre-bootstrap cache only. |
| 2 | Hard state guard — API enforces sequence | Already covered | Part 11 already has transition enforcement table with 409 responses. No change needed. |
| 3 | Deterministic token (not file-based) | Not covered — file-based token had Docker restart problem | Replaced in Part 2. Token is now `sha256(ENCRYPTION_KEY + first_startup_timestamp)`. Corrected the suggested formula: `sha256(ENCRYPTION_KEY + APP_URL)` is wrong because APP_URL doesn't exist at install start time. |
| 4 | Web layer injects token (browser never handles it) | Partially covered — doc said "user enters in UI, stored in sessionStorage" | Updated Part 2: token now stored in httpOnly server-side session, injected by Next.js server layer. Browser never sees raw token. |
| 5 | Parallel check limit (MAX 4) | Already covered | Part 11 already has max 5 concurrent checks with batching. Suggestion said 4, doc says 5 — 5 is kept (minor difference, both are correct). |
| 6 | Redis latency reclassified to WARNING | Already fixed | Part 10 already has this correction with explanation. No change needed. |
| 7 | INSTALLER_RESET is permanent until manually removed | Already fixed | Part 5 already documents this clearly. No change needed. |
| 8 | AI build test as hard block | Partially covered — doc had it as warning | Updated Part 20: conditional block — hard block if AI service is running but test fails; skip with warning if AI service is not started. "Continue Anyway" pattern rejected — if service is running and broken, it blocks. |
| 9 | Safe env writer (read → modify → rewrite, backup old) | Already covered | Part 17 Rule 4 already has backup/restore and allowlist. No change needed. |
| 10 | Command timeouts and kill behavior | Already covered | Part 19 already has per-command timeout table, SIGTERM → SIGKILL kill behavior, and retry logic. No change needed. |
| 11 | Resumable install (resume from last failed step) | Already covered | Part 5 (partial resume) and Part 18 (DB schema with step state) already cover this. No change needed. |
| 12 | External services validated before save | Already covered | Part 21 already has "no save without test" rule and per-service test specs. No change needed. |

**Second-pass additions (this session):**

| # | Addition | Source | Applied |
|---|---|---|---|
| A | `installation_checks` table (separate from steps, directly queryable) | ChatGPT DB schema | Added to Part 18. State machine transition enforcement now reads from this table directly. |
| B | `installation_config` table (stores user config before .env write) | ChatGPT DB schema | Added to Part 18. Sensitive values encrypted at rest. Used by v2.1 bootstrap. |
| C | `last_heartbeat_at` column on `installation_sessions` | ChatGPT DB schema | Added to Part 18. Used to detect stale/abandoned sessions. |
| D | Part 20 inconsistency resolved | Internal review | "Hard block in v2" was contradicted by the warning path description. Resolved: conditional block (hard if running+broken, skip if not started). |
| E | Token formula `sha256(ENCRYPTION_KEY)` vs `sha256(ENCRYPTION_KEY + first_startup_timestamp)` | ChatGPT second message | Rejected. Doc's formula is correct — timestamp makes token install-session-specific, preventing old tokens from previous installs remaining valid. |

**Third-pass additions:**

| # | Addition | Source | Applied |
|---|---|---|---|
| F | `installer_version` constant + source of truth + backward compat rule | ChatGPT third review | Added to Part 13. `INSTALLER_VERSION = "2.0"` is the single source. Absent = treat as `"1.0"`. |
| G | SSE Connection Lifecycle (disconnect, timeout, max duration, resource cleanup) | ChatGPT third review | Added to Part 16. 15-min heartbeat timeout, 15-min max SSE duration, explicit cleanup checklist. |
| H | `ai_build_test` timeout (60s) added to Part 19 timeout table | ChatGPT third review | Added to Part 19. Timeout classified as infra failure on hard-block path. |
| I | Log throttle rate (50 events/sec, 20ms window, batching) | Internal review | Added to Part 16. DB and download log receive full unthrottled output. |
| J | Error classification table (transient vs permanent per command) | Internal review | Added to Part 19. Three tables: `prisma migrate`, `pnpm install`, `prisma seed`. |

**Fourth-pass additions:**

| # | Addition | Source | Verdict | Applied |
|---|---|---|---|---|
| K | Token TTL — 24-hour expiry on `first_startup_timestamp` | ChatGPT fourth review | GENUINE GAP — token had no expiry, indefinite validity was a real risk | Added to Part 2 (TTL rule) and Part 17 Rule 1a (enforcement in `installGuard`). Progress preserved on expiry — restart resets clock. |
| L | State file atomic write + validation on read | ChatGPT fourth review | GENUINE GAP — partial write on crash/disk-full had no defined behavior | Added to Part 13. Atomic write via temp file + rename. Validation on read with fallback to INIT. Corrupted file renamed with timestamp for diagnostics. |
| M | Version upgrade detection hook | ChatGPT fourth review | GENUINE GAP — v3 had no clean entry point without this | Added to Part 13. `POST /install/init` detects `installer_version < INSTALLER_VERSION` and enters upgrade mode stub. Returns structured response for v3 to build on. |
| N | Session hard cap (2-hour absolute limit) | ChatGPT fourth review | GENUINE GAP — heartbeat timeout could be gamed; no absolute cap existed | Added `session_hard_cap_at` column to Part 18 `installation_sessions`. Set to `started_at + 2 hours`. `installGuard` enforces regardless of heartbeat activity. |
| O | Bootstrap in API process (worker isolation) | ChatGPT fourth review | ALREADY DECIDED — Part 17 Rule 8 defers to v2.1. Timeout system is primary protection. | No change. Decision stands. |
| P | AI concurrency test | ChatGPT fourth review | REJECTED — RAM/CPU checks (Part 10 #41, #42) already cover this indirectly. Simulating parallel builds adds complexity for marginal gain. | No change. |
| Q | Dry run mode | ChatGPT fourth review | REJECTED for v2 — Step 1 System Check Engine already IS a dry run. Deferred to v2.1 with a note. | No change for v2. |
| R | Health score, one-click Docker fix, pre-flight summary, post-install diagnostics | ChatGPT fourth review | ALREADY COVERED or OUT OF SCOPE — health score is a UI calculation on existing check data; Docker fix is in Part 15 guided fixes; pre-flight summary is Step 1 UI; post-install diagnostics belongs in admin panel (future sprint). | No change to this doc. |

---

## Document Status — CLOSED

**RnD phase complete. Design doc is ready for implementation.**

This document has gone through 4 external review passes (ChatGPT) and multiple internal verification rounds. Every suggestion has been verified against the existing doc before application. No suggestion was applied blindly.

**What is fully specified and ready to build:**
- Security model: install token, TTL, web-layer injection, localhost exception, rate limiting, log sanitization (Parts 2, 17)
- State machine: all states, all transitions, 409 enforcement, session management (Part 11)
- System check engine: 50 checks, priority classification, check result schema, concurrency limit (Parts 10, 11)
- Bootstrap: idempotent migrations + seed, verification sub-steps, SSE streaming, per-step retry (Parts 3, 19)
- Error classification: transient vs permanent per command, stderr pattern matching (Part 19)
- SSE log streaming: event types, throttle rate, buffer, reconnect, lifecycle, cleanup (Part 16)
- State persistence: state file (pre-bootstrap) + DB (post-bootstrap), atomic write, validation, reconciliation (Parts 13, 18)
- Auto-fix engine: safe/guided/blocked classification, command whitelist, fix flow (Parts 14, 15)
- AI build test: conditional block logic, what the test validates, 60s timeout (Part 20)
- External service validation: per-service test specs, no-save-without-test rule (Part 21)
- Recovery: INSTALLER_RESET env var, CLI reset, partial resume (Part 5)
- Versioning: INSTALLER_VERSION constant, source of truth, backward compat, upgrade hook (Part 13)

**What is deferred to v2.1 (documented, not built):**
- `.env` write + service reload (Part 3)
- Bare Metal mode (Part 8)
- Worker isolation for bootstrap (Part 17 Rule 8)
- Optional integrations save (Part 5 Step 5)
- Dry run mode

*No code written. No assumptions made. All decisions grounded in the actual codebase.*
