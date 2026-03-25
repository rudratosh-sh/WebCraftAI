# WebSwiftAI — How Installation Works Right Now

> Source: apps/api/src/controllers/install.controller.ts, apps/api/src/routes/install.routes.ts,
> apps/web/app/install/page.tsx, apps/web/middleware.ts, apps/api/src/index.ts, apps/api/prisma/seed.ts
> No assumptions. Everything described is directly evidenced from the code.

---

## Overview

Installation is split into two completely separate phases:

1. **Pre-wizard phase** — happens before the browser is opened. Requires manual steps by the person deploying.
2. **Wizard phase** — happens in the browser at `/install`. 4 steps, calls 4 API endpoints.

These two phases are not connected by any automation. The person deploying must complete phase 1 manually before phase 2 is possible.

---

## Phase 1 — Pre-Wizard (Manual, No UI)

These steps must be done manually before the wizard can be opened. None of this is automated by the application.

### 1.1 Infrastructure Must Already Be Running

From `docker-compose.yml` — the following services must be running and reachable before the API starts:

- PostgreSQL 16 — the API's `depends_on` with `service_healthy` condition means the API container will not start until Postgres passes its healthcheck (`pg_isready -U webswiftai -d webswiftai_dev`)
- Redis 7 — same `depends_on` with `service_healthy` condition (`redis-cli ping`)

If using Docker: `docker compose up` starts everything in the correct order automatically.
If not using Docker: Postgres and Redis must be started manually before the API process is launched.

### 1.2 Environment Variables Must Be Set

From `apps/api/src/index.ts` — the server calls `validateEncryptionKey()` on startup. This function (in `apps/api/src/lib/encryption.ts`) checks that `ENCRYPTION_KEY` is present and exactly 64 hex characters. If it is missing or wrong length, the server **refuses to start** — it throws and exits.

All other env vars (`DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `NEXTAUTH_SECRET`, etc.) must also be set before starting the services. There is no runtime check for most of them — they will simply cause runtime errors when the relevant feature is first used.

### 1.3 Database Migrations Must Be Run

From `apps/api/prisma/schema.prisma` — the database schema has 29 models. None of these tables exist until Prisma migrations are run manually:

```
npx prisma migrate deploy
```

This is not triggered by the wizard. The wizard assumes the tables already exist. If migrations have not been run, every API call that touches the database will crash.

### 1.4 Seed Data Must Be Run

From `apps/api/prisma/seed.ts` — the seed script creates the following records that the application depends on:

- 1 default admin user (`admin@webswiftai.local` / `admin123!`)
- 2 AI providers (OpenAI, Anthropic) with model configs
- 1 Builder config record pointing to the AI service
- 3 Plans (Free, Pro, Business) with all limit fields
- 5 Templates (Blank, Landing Page, Portfolio, SaaS Dashboard, E-commerce)
- 13 system settings defaults (app_name, app_url, registration_enabled, etc.)
- 10 languages (English, Spanish, French, German, Portuguese, Arabic, Chinese, Japanese, Russian, Indonesian)
- 3 plugins pre-registered but inactive (Stripe, PayPal, Bank Transfer)

The seed is run manually:
```
npx prisma db seed
```

This is not triggered by the wizard. The wizard creates an additional admin user and sets `app_name`/`app_url` system settings, but it does not replace the seed. The seed must run first.

### 1.5 INSTALLER_ENABLED Must Be Set to "true"

From `apps/api/src/controllers/install.controller.ts` — the very first check in `getInstallStatus` is:

```
if (process.env.INSTALLER_ENABLED !== 'true') {
  res.status(403).json({ error: { code: 'install/disabled' } })
}
```

If this env var is not set to `"true"`, every install endpoint returns 403. The wizard cannot proceed.

---

## Phase 2 — The Wizard (Browser UI at /install)

### Entry Point and Guard

From `apps/web/app/install/page.tsx` — on mount, the page immediately calls:

```
GET /api/v1/install/status
```

If the response is 403 (either `INSTALLER_ENABLED !== 'true'` or `installer_complete = 'true'` in the database), the page redirects to `/login` via `router.push('/login')`.

From `apps/web/middleware.ts` — the `/install` path is explicitly excluded from the maintenance mode check:

```
pathname.startsWith('/install')  →  NextResponse.next()  (no maintenance redirect)
```

So the install page is always accessible regardless of maintenance mode.

### Step 1 — Welcome

**What the UI shows:**
- Rocket launch icon
- "WebSwiftAI Setup" heading
- Prerequisites checklist (PostgreSQL ✓, Redis Cache ○, R2 Storage ○) — these are hardcoded UI elements, not real checks. PostgreSQL shows a green checkmark always. Redis and R2 show empty circles always. No actual connectivity test happens here.
- "Begin setup" button
- "Read installation guide" button (href="#", does nothing)

**What happens when "Begin setup" is clicked:**
- `step` state changes from 1 to 2
- No API call is made

**API calls in Step 1:** None

---

### Step 2 — Database Connection

**What the UI shows:**
- Progress bar at 50%
- Database URL text input (placeholder: `postgresql://user:password@localhost:5432/dbname`)
- "Test & continue" button (disabled until input has a value)
- "Back to configuration" button

**What happens when "Test & continue" is clicked:**

From `apps/web/app/install/page.tsx` Step2 component:

```
POST /api/v1/install/database
Body: { databaseUrl: dbUrl }
```

From `apps/api/src/routes/install.routes.ts` — this route passes through `installGuard` first:

**installGuard checks:**
1. `process.env.INSTALLER_ENABLED !== 'true'` → 403 if not enabled
2. Queries `system_settings` table for `key = 'installer_complete'` → 403 if value is `'true'`

**What `testDatabase` controller actually does:**

From `apps/api/src/controllers/install.controller.ts`:

```
await prisma.$queryRaw`SELECT 1`
```

This runs `SELECT 1` on the **already-connected database** — the one configured in `DATABASE_URL` env var. It does NOT use the `databaseUrl` value submitted from the form. The submitted URL is received in `req.body` but is never read or used by the controller. The test only verifies that the existing Prisma connection (already established at server startup) is alive.

**On success:** `{ data: { success: true } }` → UI advances to Step 3
**On failure:** `{ error: { code: 'install/database_error' } }` → UI shows error message

---

### Step 3 — Admin Account

**What the UI shows:**
- App Name input
- App URL input (type="url")
- Your Name input
- Admin Email input (with `alternate_email` icon)
- Admin Password input (with visibility toggle + 4-segment strength bar)
- "Create account" button
- "Go back to Database settings" button

**What happens when "Create account" is clicked:**

From `apps/web/app/install/page.tsx` Step3 component — two sequential API calls are made:

**Call 1:**
```
POST /api/v1/install/admin
Body: { name, email, password, appName, appUrl }
```

From `apps/api/src/controllers/install.controller.ts` — `createAdminUser`:

1. Queries `users` table for any user with `role = 'admin'`
2. If no admin exists: hashes the password with bcrypt (cost 10), creates a new user record with `role: 'admin'` and `emailVerifiedAt: new Date()` (pre-verified, no email sent)
3. If an admin already exists: skips user creation entirely (no error, no update)
4. Upserts `system_settings` record: `key = 'app_name'`, `value = appName`, `group = 'general'`
5. Upserts `system_settings` record: `key = 'app_url'`, `value = appUrl`, `group = 'general'`
6. Returns `{ data: { success: true } }`

**Call 2 (immediately after Call 1 succeeds, no await between them in the UI):**
```
POST /api/v1/install/complete
```

From `apps/api/src/controllers/install.controller.ts` — `completeInstall`:

1. Upserts `system_settings` record: `key = 'installer_complete'`, `value = 'true'`, `group = 'general'`
2. Returns `{ data: { success: true } }`

**Important:** Both calls happen in the same `handleSubmit` function. `completeInstall` is called immediately after `createAdminUser` returns 200, without waiting for any user confirmation. There is no separate "confirm" step.

**On success of both calls:** `step` state changes to 4, `appName` and `appUrl` are passed up to root state

**Error handling:** If either call fails, the UI catches the error but only shows a loading state change — there is no error message displayed to the user in Step 3 on failure.

---

### Step 4 — Complete

**What the UI shows:**
- Emerald check circle with ping animation
- "Installation complete!" heading
- Application Details summary card showing: App Name (from Step 3 state), App URL (from Step 3 state), System Status: "Optimal" (hardcoded)
- "Go to sign in" button → `router.push('/login')`
- "Download Install Log" button (no onClick handler — does nothing)

**API calls in Step 4:** None

**What happens after Step 4:**
- User clicks "Go to sign in" → redirected to `/login`
- From this point, `GET /api/v1/install/status` returns 403 (`install/already_complete`) because `installer_complete = 'true'` is now in the database
- The install page's `useEffect` on mount will redirect to `/login` if anyone navigates to `/install` again

---

## What the Wizard Does NOT Do

Based on reading the actual controller code — the following are NOT done by the wizard:

1. Does not run Prisma migrations — tables must already exist
2. Does not run the seed script — plans, templates, AI providers, languages must already be seeded
3. Does not test Redis connectivity — no Redis check anywhere in the install flow
4. Does not test R2/storage connectivity — no storage check anywhere in the install flow
5. Does not configure email — no email settings in the wizard
6. Does not use the database URL entered in Step 2 — the field is cosmetic; the actual DB connection is from `DATABASE_URL` env var set before server start
7. Does not send any email to the admin after account creation — `emailVerifiedAt` is set directly in the database
8. Does not create a session or log the admin in — after Step 4, the admin must manually log in at `/login`
9. Does not set `INSTALLER_ENABLED=false` in the env file — it only sets `installer_complete=true` in the database. The env var remains `true` but the database flag blocks re-entry.
10. Does not validate that the App URL entered is actually reachable

---

## Lock Mechanism — How Re-entry Is Prevented

Two independent checks prevent the wizard from running again after completion:

**Check 1 — API level (installGuard in install.routes.ts):**
Every POST endpoint (`/database`, `/admin`, `/complete`) runs `installGuard` which queries `system_settings` for `installer_complete = 'true'`. If found, returns 403.

**Check 2 — Frontend level (useEffect in install/page.tsx):**
On mount, the page calls `GET /api/v1/install/status`. The `getInstallStatus` controller checks both `INSTALLER_ENABLED` and `installer_complete`. If either blocks, it returns 403. The frontend catches the 403 and calls `router.push('/login')`.

**Gap:** `GET /api/v1/install/status` does NOT go through `installGuard`. It has its own inline checks. The POST endpoints use `installGuard`. Both check the same `installer_complete` key but through different code paths.

---

## Summary Table

| Step | UI Action | API Call | What API Actually Does |
|---|---|---|---|
| Pre-wizard | Manual | None | Run `prisma migrate deploy`, `prisma db seed`, set env vars, start Docker |
| Step 1 | Click "Begin setup" | None | Nothing |
| Step 2 | Enter DB URL, click "Test & continue" | `POST /install/database` | Runs `SELECT 1` on existing Prisma connection. Ignores submitted URL. |
| Step 3 | Fill form, click "Create account" | `POST /install/admin` then `POST /install/complete` | Creates admin user (if none exists), upserts app_name + app_url, sets installer_complete=true |
| Step 4 | Click "Go to sign in" | None | Redirects to /login |

---

*Report generated from direct code reading. No assumptions made.*
*Files read: install.controller.ts, install.routes.ts, install/page.tsx, middleware.ts, index.ts, seed.ts*
