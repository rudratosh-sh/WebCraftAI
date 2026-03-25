# Installer v2 — Impact Analysis
> What happens to the current system and all planned future work if we implement the v2 installer design.
> Based on: INSTALLER_V2_DESIGN.md, DOC1, DOC9, DOC11, DOC12, schema.prisma, sprint-2 requirements + tasks.
> No code. RnD phase only.

---

## 1. What v2 Actually Replaces

The current installer (Sprint 2, Module 1.2.7) is:
- 4 API endpoints: `GET /install/status`, `POST /install/database`, `POST /install/admin`, `POST /install/complete`
- 1 controller: `install.controller.ts`
- 1 route file: `install.routes.ts`
- 1 frontend page: `apps/web/app/install/page.tsx`
- 1 guard: `installGuard` middleware in `install.routes.ts`

v2 replaces ALL of these completely. Nothing from the current installer survives into v2 except the concept of `installer_complete` in `system_settings`.

---

## 2. Database Schema Impact

### 2.1 New Tables Required

v2 introduces 5 new tables (Part 18 of the design doc):

| Table | When Created | Notes |
|---|---|---|
| `installation_sessions` | Bootstrap migration | One row per install attempt |
| `installation_steps` | Bootstrap migration | One row per step per session |
| `installation_checks` | Bootstrap migration | One row per check per session |
| `installation_logs` | Bootstrap migration | All log events, bigserial PK for SSE replay |
| `installation_config` | Bootstrap migration | User-entered config before .env write |

**Problem:** These tables are created by the bootstrap migration — but the bootstrap step IS the installer. This is a chicken-and-egg problem.

**Resolution (from design doc Part 13):** Before bootstrap, state is stored in `install.state.json` (local file). The DB tables only exist after bootstrap completes. So the installer uses the state file for pre-bootstrap states and the DB for post-bootstrap states. The 5 new tables are created as part of the initial migration that bootstrap runs — they exist from the moment migrations complete.

**Impact on `schema.prisma`:**
- 5 new Prisma models must be added
- New enums: `InstallSessionStatus`, `InstallStepStatus`, `InstallCheckStatus`, `InstallCheckSeverity`, `InstallLogType`, `InstallEventType`
- `schema.prisma` is a LOCKED FILE per DOC11 Section B — changes only via `prisma migrate dev`
- This means a new migration file is required: `20260XXX_installer_v2_tables/migration.sql`
- The seed script does NOT need to change — installer tables start empty

**Impact on DOC11:**
- Section E.2 (Prisma) needs the new migration listed
- Section B (Locked Files) note: `schema.prisma` changes are expected here — this is a planned migration, not a violation

**Impact on DOC12:**
- Module 1.2.7 (InstallerWizard) needs to be replaced with a new module definition
- The new module is significantly larger in scope — it should be split into sub-modules

### 2.2 Existing Schema — No Changes

The existing 29 models are untouched. `system_settings` still holds `installer_complete`. The `installGuard` still reads from `system_settings`. No existing model is modified.

---

## 3. API Layer Impact

### 3.1 Endpoints That Are Deleted

| Current Endpoint | Status in v2 |
|---|---|
| `GET /api/v1/install/status` | Replaced — new endpoint has different response shape |
| `POST /api/v1/install/database` | Deleted — database URL is no longer accepted from user input |
| `POST /api/v1/install/admin` | Kept but moved to Step 4 — same logic, different state guard |
| `POST /api/v1/install/complete` | Kept but moved to Step 6 — now requires VALIDATED state |

### 3.2 New Endpoints Required

| New Endpoint | Purpose |
|---|---|
| `POST /api/v1/install/init` | Initialize session, return OS info + current state |
| `POST /api/v1/install/mode` | Select Docker or Bare Metal mode |
| `GET /api/v1/install/checks` | Run all system checks (SSE stream) |
| `POST /api/v1/install/fix` | Run auto-fix for a specific check |
| `POST /api/v1/install/bootstrap` | Run migrations + seed (SSE stream) |
| `GET /api/v1/install/bootstrap/status` | Check if bootstrap already ran |
| `GET /api/v1/install/validate` | Final validation checks |
| `GET /api/v1/install/logs` | SSE log stream |
| `POST /api/v1/install/config` | Save config values (v2.1 only — stub in v2) |
| `POST /api/v1/install/optionals` | Save optional integrations (v2.1 only — stub in v2) |

### 3.3 Impact on `install.routes.ts`

The current file is a complete rewrite. The `installGuard` middleware is kept but extended:
- Still checks `installer_complete` in `system_settings`
- Now also checks `INSTALLER_RESET=true` env var for bypass
- Now validates `X-Install-Token` header (except localhost)
- Returns 404 after completion (not 403) — fingerprinting protection

### 3.4 Impact on `install.controller.ts`

Complete rewrite. The new controller is significantly larger:
- Needs access to `child_process` (shell command execution)
- Needs direct `pg` connection (not Prisma) for pre-bootstrap DB checks
- Needs direct `ioredis` connection (not the app Redis client) for pre-bootstrap Redis checks
- Needs `fs` for state file read/write
- Needs SSE response handling (chunked transfer encoding, keep-alive)

This is a new dependency surface. The controller now imports things the rest of the API never imports directly (`pg`, raw `ioredis`, `child_process`, `os`, `net`).

**Risk — Installer controller as single point of failure:**

The installer controller runs shell commands, holds direct DB/Redis connections, streams SSE, and writes to the filesystem — all inside the main API process. Failure scenarios that try/catch alone cannot protect against:

- A stuck child process (e.g. `pnpm install` hanging on a broken postinstall script) does not throw — it just never resolves. The event loop is not blocked but the SSE connection is held open indefinitely.
- A memory leak from a long-running SSE stream accumulating log events can degrade the main API over time.
- An infinite retry loop in the command engine (if retry logic has a bug) can consume CPU without throwing.

**v2 mitigation (what the design doc actually provides):**
The primary protection in v2 is NOT try/catch — it is the command timeout system defined in Part 19 of the design doc. Every shell command has a hard timeout with `SIGTERM` → `SIGKILL` escalation. `pnpm install` is killed after 10 minutes, `prisma migrate` after 5 minutes, etc. This prevents the stuck-process scenario. SSE connections are scoped to the install session and cleaned up on `POST /install/complete`. The try/catch + error boundaries are a secondary layer.

**v2.1 plan (from design doc Part 17 Rule 8):**
Shell execution moves to a dedicated worker thread or child process fork that is spawned per command and terminated after each command completes. This is the correct long-term fix. Deferred to v2.1 because the timeout system in v2 covers the primary failure mode.

**Impact on implementation:** The command execution engine must implement the Part 19 timeout/kill behavior correctly. A try/catch without the timeout system is insufficient. This is a build-time constraint, not a design gap.

### 3.5 Impact on `index.ts`

The install routes are only mounted when `INSTALLER_ENABLED=true`. This is already the case. No change needed to the mount logic — but the token validation middleware is new and must be added before the routes are mounted.

---

## 4. Frontend Impact

### 4.1 `apps/web/app/install/page.tsx`

Complete rewrite. The current 4-step wizard becomes a 7-step wizard (Steps 0–6 plus the Complete screen). The new page is significantly more complex:

| Current | v2 |
|---|---|
| Static checklist (hardcoded) | Live check results via SSE |
| DB URL input field | No DB URL input — validates existing .env |
| Admin form → complete | Admin form → optional integrations → final validation → complete |
| No log streaming | SSE log console panel |
| No retry mechanism | Per-step retry with resume |
| No mode selection | Docker vs Bare Metal mode selection |

**New frontend dependencies needed:**
- SSE client (`EventSource` API — built into browser, no package needed)
- A log console component (scrolling, color-coded, auto-scroll)
- A check result component (spinner → pass/fail with expandable "how to fix")
- A progress stepper component (7 steps)

These are new components that don't exist anywhere in the current component library. They need to be created.

### 4.2 New Components Required

| Component | Location | Used By |
|---|---|---|
| `InstallCheckItem.tsx` | `apps/web/components/install/` | Step 1 |
| `InstallLogConsole.tsx` | `apps/web/components/install/` | Step 3 (bootstrap) |
| `InstallStepIndicator.tsx` | `apps/web/components/install/` | All steps |
| `InstallModeCard.tsx` | `apps/web/components/install/` | Step 0 |

These components are installer-specific and should live in `apps/web/components/install/`. This is a new directory not currently in DOC11.

**Impact on DOC11:** Section D.7 currently lists only `apps/web/app/install/page.tsx`. A new subsection is needed for `apps/web/components/install/`.

### 4.3 Next.js Server-Side Token Injection

The design doc (Part 2) specifies that the install token is stored in an httpOnly server-side session and injected by the Next.js server layer into API calls. This requires:

- A Next.js server action or API route that stores the token in an encrypted server-side session
- The install page's API calls must go through this server layer, not directly to the Express API
- This is a different pattern from how the rest of the app works (the rest uses `api-client.ts` directly from client components)

**Impact on `apps/web/lib/api-client.ts`:** The install flow needs a separate API client or a special mode that routes through a Next.js server action. The existing `api-client.ts` is not designed for this. Options:
1. Create `apps/web/lib/install-client.ts` — a separate client for install API calls that goes through a Next.js server action
2. Add a server action file: `apps/web/app/install/actions.ts`

Option 2 is cleaner and doesn't pollute the main API client.

**Impact on DOC11:** `apps/web/app/install/actions.ts` needs to be added to Section D.7.

### 4.4 `apps/web/middleware.ts`

The current middleware handles maintenance mode (Sprint 2) and will handle subdomain routing (Sprint 5). The installer redirect logic is currently in the install page itself (client-side redirect if `GET /install/status` returns 403).

In v2, the installer guard logic should move to middleware: if `installer_complete=true` and user navigates to `/install`, redirect to `/login`. This is a small addition to `middleware.ts`.

**Risk:** `middleware.ts` is a LOCKED FILE per DOC11 Section B. Any change requires a DOC11 update. The Sprint 5 subdomain routing addition is already planned. The installer redirect is a small addition that should be coordinated with the Sprint 5 middleware work.

---

## 5. Sprint Plan Impact

### 5.1 Sprint 2 — Module 1.2.7 (InstallerWizard)

**Current scope (from DOC12):**
- 4 API endpoints
- 1 controller
- 1 route file
- 1 frontend page
- 4 stitch designs

**v2 scope:**
- 10+ API endpoints
- 1 controller (complete rewrite, much larger)
- 1 route file (complete rewrite)
- 1 frontend page (complete rewrite)
- 4 new frontend components
- 1 server action file
- 1 new migration (5 new DB tables)
- State file management (`install.state.json`)
- SSE streaming infrastructure

**Effort delta:** v2 is approximately 5–8x the effort of the current Sprint 2 installer. The current installer is a 1–2 day task. v2 is a 1–2 week task minimum.

**Recommendation:** The current Sprint 2 installer (v1) should be implemented as planned to unblock the rest of Sprint 2. v2 is implemented as a separate sprint task after Sprint 2 is complete. The v1 installer is then replaced by v2 before the product ships.

This is the correct sequencing because:
- Sprint 2 has 7 other modules (1.2.1–1.2.6, 1.2.8) that don't depend on the installer
- The v1 installer unblocks the admin panel and settings (which depend on `installer_complete`)
- v2 can be built and tested independently without blocking other sprint work

### 5.2 Sprint 3–6 — No Direct Impact

The installer is a pre-launch concern. Sprints 3–6 (billing, builder, preview, publishing, GDPR) do not depend on the installer at all. They depend on the database being seeded and the admin user existing — both of which are handled by the installer (v1 or v2).

**One exception:** Sprint 6 includes the production Docker Compose config (`docker-compose.prod.yml`). The v2 installer's Docker-first approach means the production compose file should be designed with the installer's health check requirements in mind. Specifically:
- The API service needs a health check that the installer can poll
- The installer needs to be able to reach the AI service health endpoint
- The `INSTALLER_ENABLED` env var needs to be in the production compose file

This is a coordination point, not a blocker.

---

## 6. Document Impact — What Needs Updating

### 6.1 DOC11 (File Structure) — MUST UPDATE

| Section | Change Required |
|---|---|
| Section B (Locked Files) | Add note: `install.state.json` is a runtime file, not a source file — not tracked in git |
| Section D.7 (Install Wizard) | Add `apps/web/app/install/actions.ts` (server action for token injection) |
| New Section D.7a | Add `apps/web/components/install/` directory with 4 new components |
| Section E.2 (Prisma) | Add new migration for installer v2 tables |
| Section E.4 (Routes) | Update `install.routes.ts` description to reflect v2 endpoint set |
| Section E.5 (Controllers) | Update `install.controller.ts` description |

### 6.2 DOC12 (Module Tracker) — MUST UPDATE

| Module | Change Required |
|---|---|
| 1.2.7 — InstallerWizard | Replace current module definition with v2 scope. Split into sub-modules: 1.2.7a (state machine + token), 1.2.7b (system check engine), 1.2.7c (bootstrap step), 1.2.7d (frontend wizard) |
| New module | Add `1.2.7e — InstallerV2Migration` for the 5 new DB tables |

### 6.3 DOC9 (Phase 1 Plan) — SHOULD UPDATE

| Section | Change Required |
|---|---|
| Sprint 2 installer task | Add note: "v1 installer implemented in Sprint 2 as planned. v2 installer is a separate task — see INSTALLER_V2_DESIGN.md" |
| Sprint 6 or new sprint | Add installer v2 as a named deliverable with its own sprint slot |

### 6.4 Sprint 2 Requirements (`sprint-2/requirements.md`) — SHOULD UPDATE

The current requirements for Module 1.2.7 describe the v1 installer. They should be kept as-is for Sprint 2 implementation. A note should be added: "This is the v1 installer. v2 is defined in INSTALLER_V2_DESIGN.md and will replace this after Sprint 2 ships."

### 6.5 Sprint 2 Tasks (`sprint-2/tasks.md`) — NO CHANGE

T-11 tasks describe the v1 installer and are already marked complete. No change needed.

### 6.6 `.env.example` — MUST UPDATE

v2 introduces new env vars that don't exist in the current `.env.example`:

| New Var | Purpose |
|---|---|
| `INSTALLER_RESET` | Bypass installer lock for re-installation |
| `INSTALLER_ENABLED` | Already exists — no change |

The `INSTALLER_RESET` var needs to be added to `.env.example` with a comment explaining its purpose and the security warning (must be removed after re-installation).

**Security note (from design doc Part 5):** `INSTALLER_RESET=true` permanently disables the installer lock until manually removed. It must never be left enabled in a production environment. The README must document: "After re-running the installer, remove `INSTALLER_RESET=true` from your `.env` file and restart your services immediately. Leaving it in place is a security risk — anyone who can reach `/install` can re-run the installer." This flag should also be logged as a security event in the install log when detected, so the audit trail shows it was used.

### 6.7 `docker-compose.yml` — SHOULD UPDATE

The v2 installer validates Docker service health. The current compose file has healthchecks for postgres and redis. The installer also needs to probe the API and AI service health endpoints. The compose file should ensure:
- API service has a `healthcheck` defined (currently missing)
- AI service has a `healthcheck` defined (currently missing)

This is not a blocker for v2 development but should be done before v2 ships.

---

## 7. New Dependencies

### 7.1 API (`apps/api/package.json`)

| Package | Purpose | Already Present |
|---|---|---|
| `pg` | Direct PostgreSQL connection for pre-bootstrap checks | No — Prisma abstracts this |
| `ioredis` | Already used for Redis client | Yes |
| `node-os-utils` or native `os` | Memory/CPU checks | `os` is Node built-in — no package needed |

`pg` is the only new package dependency. It's a small, stable package. Risk: low.

### 7.2 Web (`apps/web/package.json`)

No new packages needed. SSE uses the browser's native `EventSource` API. The server action pattern uses Next.js built-ins.

---

## 8. Security Model Impact on Existing Code

### 8.1 `installGuard` Middleware

The current guard checks `installer_complete` in `system_settings`. v2 extends this with:
- Token validation (`X-Install-Token` header)
- Localhost exception
- 404 response after completion (currently returns 403)

**Impact:** The 403 → 404 change after completion is a breaking change for the frontend. The current `apps/web/app/install/page.tsx` checks for 403 to redirect to `/login`. After v2, it needs to check for 404 instead. This is a one-line change but must be coordinated.

### 8.2 Rate Limiting

The current `rateLimit.ts` has limiters for auth endpoints. v2 adds installer-specific rate limiters (separate from the main rate limiter, using in-memory counters because Redis may not be available during install). These should be added to `rateLimit.ts` or a new `installRateLimit.ts` file.

**Impact on DOC11:** If a new file is created, it needs to be added to Section E.7 (Middleware).

---

## 9. Conflicts With Planned Future Work

### 9.1 Sprint 5 — `apps/web/middleware.ts`

Sprint 5 adds subdomain routing to `middleware.ts`. The v2 installer adds a small installer redirect check to `middleware.ts`. Both touch the same locked file.

**Resolution:** The installer redirect check should be added to `middleware.ts` as part of the v2 installer implementation, before Sprint 5 starts. Sprint 5 then adds subdomain routing on top of the existing maintenance mode + installer redirect logic. The order matters — subdomain routing must come after the installer check (you don't want subdomain routing to intercept `/install`).

### 9.2 Sprint 6 — `docker-compose.prod.yml`

The production compose file is built in Sprint 6. The v2 installer's Docker-first approach requires the production compose file to have healthchecks on the API and AI service. This is a coordination point: whoever builds `docker-compose.prod.yml` in Sprint 6 needs to know about the installer's health check requirements.

**Resolution:** Add a note to the Sprint 6 task for `docker-compose.prod.yml`: "API and AI service must have healthcheck definitions — required by installer v2."

### 9.3 Sprint 4 — AI Service

The v2 installer's final validation step (Step 6) calls a build capability test on the AI service. This is NOT a simple HTTP ping — it is a lightweight build capability test added as the last check in Step 6, after all other final validation checks pass.

**Classification logic (from design doc Part 20 — conditional block):**

| AI service state | Build test result | Installer action |
|---|---|---|
| Not running (connection refused) | Test skipped | Warning on completion screen: "AI service not running. Start it before users can create builds." Install can complete. |
| Running (ping succeeds) | Build test passes | Proceed to complete |
| Running (ping succeeds) | Build test fails | Hard block. Service is up but broken. Installer does not complete. User must fix or stop the AI service. |

This is not a "soft block with Continue Anyway" — that pattern hides severity. If the service is running and broken, the installer blocks. The escape hatch is only for the case where the service was never started.

**What the build test actually checks (Part 20):**
- `AI_SERVICE_SERVER_KEY` matches between API and AI service
- AI service can spawn a child process (`node --version` via `child_process.spawn`)
- Workspace directory is writable (test file create + delete)
- npm registry is reachable from the AI service's network context

**Impact on DOC11:** `packages/ai-service/src/routes.ts` needs a new route entry for `POST /test-build`. This is a new endpoint on the AI service, not the main API.

**Impact on DOC12:** The AI service module (Sprint 4) should note that `POST /test-build` is required by the installer v2 and should be implemented as part of the AI service scaffold.

### 9.4 Sprint 4 — `builder.service.ts` and `AI_SERVICE_SERVER_KEY`

The v2 installer validates that `AI_SERVICE_SERVER_KEY` is set and non-empty. This key is also used by `builder.service.ts` (Sprint 4) to authenticate requests to the AI service. The installer check and the builder service both depend on the same env var being correctly set.

No conflict — this is actually a benefit. The installer catches a misconfigured `AI_SERVICE_SERVER_KEY` before the builder ever tries to use it.

---

## 9.5 Installer Version Tracking — Gap Identified

Neither the design doc nor this impact analysis previously defined a versioning strategy for the installer itself. This is a genuine gap.

**The problem:** When v3 ships with schema changes, there is no way to know which installer version ran on a given deployment. If a user re-runs the installer after upgrading from v2 to v3, the system cannot determine whether the existing DB schema matches what v3 expects.

**Resolution — add `installer_version` to two places:**

1. `installation_sessions` table (Part 18 of design doc) — add `installer_version varchar(10)` column. Populated on `POST /install/init` with the current installer version string (e.g. `"2.0"`). This is a schema change to the design doc.

2. State file (`install.state.json`) — add `installer_version: "2.0"` field. Written on first startup alongside `first_startup_timestamp`. This ensures the version is readable even before bootstrap (before the DB tables exist).

3. `system_settings` table — after `POST /install/complete`, write `installer_version = "2.0"` as a new key alongside `installer_complete`. This makes the version queryable from the admin panel and from future upgrade scripts without needing to query the `installation_sessions` table.

**Impact on design doc:** Part 18 `installation_sessions` schema needs `installer_version` column added. Part 11 state machine `POST /install/init` response should include `installer_version`. Part 13 state file spec should include `installer_version` field.

**Impact on this document:** Section 2.1 new tables — `installation_sessions` column list needs `installer_version`. Section 6.6 `.env.example` — no change needed (version is hardcoded in the installer, not an env var).

---

## 10. What Does NOT Change

To be explicit about what v2 does NOT affect:

- All 29 existing Prisma models — untouched
- All auth endpoints (Sprint 1 + Sprint 2) — untouched
- All admin endpoints — untouched
- All billing endpoints (Sprint 3) — untouched
- All builder endpoints (Sprint 4) — untouched
- All publishing endpoints (Sprint 5) — untouched
- All GDPR/referral/notification endpoints (Sprint 6) — untouched
- `system_settings` table and `installer_complete` key — untouched
- `INSTALLER_ENABLED` env var — untouched
- NextAuth configuration — untouched
- Dashboard layout, admin layout — untouched
- All shadcn/ui components — untouched
- All existing middleware except `installGuard` — untouched

---

## 11. Implementation Sequencing Recommendation

Based on the impact analysis, the recommended sequencing is:

1. **Sprint 2 (now):** Implement v1 installer as planned (T-11 tasks). This is already done per the task tracker. Do not touch it.

2. **After Sprint 2, before Sprint 3:** Implement v2 installer as a standalone task. It does not block Sprint 3–6 work. It can be developed in parallel with Sprint 3 if there are multiple developers.

3. **Before Sprint 4 AI service work:** Add `POST /test-build` endpoint to the AI service scaffold. This is a small addition that should be included in the Sprint 4 AI service module.

4. **Before Sprint 5 middleware work:** Add installer redirect logic to `middleware.ts` as part of v2 installer. Sprint 5 then adds subdomain routing on top.

5. **Sprint 6 production compose:** Add healthchecks to API and AI service in `docker-compose.prod.yml`.

---

## 12. Summary of Required Document Changes

| Document | Change Type | Priority |
|---|---|---|
| `docs/INSTALLER_V2_DESIGN.md` | Already up to date | — |
| `docs/DOC11_FILE_STRUCTURE.md` | Add new files/dirs for v2 installer | HIGH |
| `docs/DOC12_MODULE_TRACKER.md` | Replace Module 1.2.7 with v2 scope | HIGH |
| `docs/DOC9_PHASE1_PLAN.md` | Add v2 installer as named deliverable | MEDIUM |
| `.env.example` | Add `INSTALLER_RESET` var with warning | HIGH |
| `docker-compose.yml` | Add healthchecks for API + AI service | MEDIUM |
| `docker-compose.prod.yml` (Sprint 6) | Same healthchecks | MEDIUM |
| `sprint-2/requirements.md` | Add v1/v2 note to Module 1.2.7 | LOW |
| AI service `routes.ts` (Sprint 4) | Add `POST /test-build` endpoint | HIGH (before Sprint 4 ships) |

---

*No code. RnD phase. All findings based on reading existing docs and codebase.*

---

## 13. ChatGPT Review Verification — Second Pass

> Date: March 22, 2026
> Process: Each ChatGPT point verified against INSTALLER_V2_DESIGN.md (all 22 parts) and this document before any update was applied. Updates made only for genuine gaps not already covered.

| # | ChatGPT Point | Verdict | Design Doc Reference | Action Taken |
|---|---|---|---|---|
| 1 | Chicken-egg problem — bootstrap verification layer missing | ALREADY COVERED | Part 3 Step 3 (bootstrap sub-steps: migrate → verify tables → seed → verify records). Part 11 state machine enforces BOOTSTRAP_FAILED state. Part 13 DB reconciliation on every status read. | No change — ChatGPT did not read the design doc carefully enough. |
| 2 | Installer controller = single point of failure — try/catch too weak | GENUINE GAP in impact analysis | Part 17 Rule 8 (worker isolation deferred to v2.1). Part 19 (command timeouts — the actual primary protection). | Updated Section 3.4 to clarify that the primary protection is the Part 19 timeout/kill system, not try/catch. Added v2.1 worker isolation plan reference. |
| 3 | Token flow — session loss on restart | ALREADY COVERED | Part 2 — deterministic token: `sha256(ENCRYPTION_KEY + first_startup_timestamp)`. Survives container restarts. No file needed. ChatGPT's "fix" is exactly what the doc already defines. | No change. |
| 4 | Bootstrap safety guard — block if DB already has data | ALREADY COVERED | Part 11 state machine: bootstrap only reachable from SYSTEM_CHECKED state. `installGuard` returns 404 if `installer_complete = 'true'`. Part 13 DB reconciliation detects existing data. Bootstrap seed uses upsert — safe to re-run. | No change. |
| 5 | AI build test — timeout, failure criteria, retry behavior weakly defined | GENUINE GAP in impact analysis | Part 20 — full conditional block logic (hard block if running+broken, skip if not started). But Section 9.3 of impact analysis only said "Step 6 calls /test-build" with no detail. | Updated Section 9.3 with the full classification table and what the build test actually checks, referencing Part 20. |
| 6 | No versioning strategy — `installation_version` field missing | GENUINE GAP — not in either doc | Not in design doc or impact analysis. | Added new Section 9.5 defining `installer_version` in `installation_sessions` table, state file, and `system_settings`. Design doc Part 18 needs `installer_version` column added. |
| 7 | No rollback strategy — bootstrap fails midway | ALREADY COVERED | Part 12 Scenario 5 (migration success + seed failure). Part 19 retry logic per command (`prisma_migrate`: 3 retries, `prisma_seed`: 3 retries). Part 19 per-step sub-state machine (retry only failed sub-step, not the whole bootstrap). | No change. |
| 8 | No multi-user protection — two simultaneous installs | ALREADY COVERED | Part 11: "There is at most one active session at a time." Part 18 `installation_sessions.last_heartbeat_at` for stale session detection. Second `POST /install/init` while session active returns 409. | No change. |
| 9 | Over-engineering — phase it | ALREADY PHASED | The design doc is already structured as v2 (core) → v2.1 (auto-fix, .env write, bare metal, worker isolation) → v2.2 (advanced validation). The phasing ChatGPT recommends is exactly what the doc defines. | No change. |
| 10 | Mixing installer + DevOps automation | STRATEGIC OPINION — REJECTED | The 50-check system and auto-fix engine are intentional scope. WordPress-style installers that don't check DB permissions cause silent failures. The scope is justified. The design doc Part 7 explicitly defines this as "Environment Validator + Guided Setup Engine" — the same model as WordPress, Ghost, and Discourse. | No change. |

**Summary of changes made to this document (second pass):**
- Section 3.4 rewritten to clarify the real crash protection mechanism (Part 19 timeouts) and the v2.1 worker isolation plan
- Section 9.3 rewritten with the full AI build test classification table and test scope from Part 20
- Section 9.5 added — installer version tracking (genuine gap, not in either doc previously)
- This verification table added

**Design doc changes required as a result (second pass):**
- Part 18 `installation_sessions` schema: `installer_version varchar(10)` column added ✓
- Part 11 `POST /install/init` response: `installer_version` field added ✓
- Part 13 state file spec: `installer_version` field + version source of truth + backward compatibility rule added ✓

---

## 14. ChatGPT Review Verification — Third Pass

> Date: March 22, 2026
> Process: Each point verified against INSTALLER_V2_DESIGN.md before any update was applied.

| # | ChatGPT Point | Verdict | Design Doc Reference | Action Taken |
|---|---|---|---|---|
| 1 | Version source of truth — where does `installer_version` value come from? | GENUINE GAP | Not defined in either doc. `installer_version` was added to 4 places but the origin was never stated. | Added to design doc Part 13: `INSTALLER_VERSION = "2.0"` is a hardcoded constant, defined once, read everywhere. Single-source rule prevents drift. Backward compatibility rule added: absent = treat as `"1.0"`. |
| 2 | SSE cleanup — orphaned connections on browser close / crash / timeout | GENUINE GAP | Part 16 covered reconnect and log buffer but had no lifecycle rules for disconnect, timeout, or max duration. `last_heartbeat_at` existed in Part 18 but nothing consumed it. | Added SSE Connection Lifecycle section to Part 16: client disconnect → `req.close` cleanup, 15-minute heartbeat timeout → session abandoned, 15-minute max SSE duration cap, explicit resource cleanup checklist (pg, ioredis, timers) on any close path. |
| 3 | Build test timeout — what if `POST /test-build` hangs? | GENUINE GAP | Part 20 defined the test but no timeout. Part 19 timeout table had no entry for the build test. | Added `ai_build_test` row to Part 19 timeout table: 60-second timeout. Timeout classified as infra failure (same hard-block path as running+broken). |
| 4 | Backward compatibility — v1 installs have no `installer_version` in system_settings | GENUINE GAP | Not in either doc. Would cause null-handling bugs in upgrade scripts and admin panel. | Added backward compatibility rule to design doc Part 13: if `installer_version` absent → treat as `"1.0"`. Applied at the read layer, not scattered as null checks. |
| 5 | INSTALLER_RESET security note — not reinforced in impact analysis | CROSS-REFERENCE GAP (impact analysis only) | Design doc Part 5 already has the full security warning. Impact analysis Section 6.6 mentioned the var but didn't reference the security implications. | Updated Section 6.6 of impact analysis with the security note: must be removed immediately after use, should be logged as a security event in the install log. |

**Summary of changes made (third pass):**
- Design doc Part 13: version source of truth + backward compatibility rule added
- Design doc Part 16: SSE Connection Lifecycle section added (disconnect, timeout, max duration, resource cleanup)
- Design doc Part 19: `ai_build_test` timeout row added (60s, classified as infra failure on timeout)
- Impact analysis Section 6.6: INSTALLER_RESET security note added with reference to design doc Part 5

*No code. RnD phase. All findings based on reading existing docs and codebase.*
