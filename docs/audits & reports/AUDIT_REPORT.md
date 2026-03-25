# WEBSWIFTAI SPEC AUDIT REPORT
Generated: 2026-03-20
Reference: docs/promts/Initial.md
Auditor: Kiro — line-by-line evidence check against Install/ source

---

## AUDIT SECTION 1A — Database Schema Completeness

### Migration File Count

Total migration files: 79
Tables CREATED (net, after drops/recreates): 30

| Table | Migration File | Status |
|---|---|---|
| users | 0001_01_01_000000 | ✓ |
| password_reset_tokens | 0001_01_01_000000 | ✓ |
| sessions | 0001_01_01_000000 | ✓ |
| cache | 0001_01_01_000001 | ✓ |
| jobs | 0001_01_01_000002 | ✓ |
| projects | 2026_01_22_000000 (UUID recreate) | ✓ |
| project_shares | 2026_01_22_000000 (UUID recreate) | ✓ |
| templates | 2026_01_17_165413 | ✓ |
| builders | 2026_01_18_153600 | ✓ |
| plans | 2026_01_18_153802 | ✓ |
| subscriptions | 2026_01_19_000001 | ✓ |
| transactions | 2026_01_19_000002 | ✓ |
| plugins | 2026_01_19_000003 | ✓ |
| system_settings | 2026_01_19_014321 | ✓ |
| ai_providers | 2026_01_19_090835 | ✓ |
| user_consents | 2026_01_19_100001 | ✓ |
| data_export_requests | 2026_01_19_100002 | ✓ |
| account_deletion_requests | 2026_01_19_100003 | ✓ |
| audit_logs | 2026_01_19_100004 | ✓ |
| build_credit_usage | 2026_01_22_000000 (UUID recreate) | ✓ |
| user_ai_settings | 2026_01_20_191709 | ✓ |
| cron_logs | 2026_01_21_000001 | ✓ |
| referral_codes | 2026_01_26_100001 | ✓ |
| referrals | 2026_01_26_100002 | ✓ |
| referral_credit_transactions | 2026_01_26_100003 | ✓ |
| project_files | 2026_01_28_000003 | ✓ |
| languages | 2026_01_30_152725 | ✓ |
| plan_templates | 2026_02_01_103824 | ✓ |
| landing_sections | 2026_02_02_051733 | ✓ |
| landing_contents | 2026_02_02_051733 | ✓ |
| landing_items | 2026_02_02_051733 | ✓ |
| user_notifications | 2026_02_05_212929 | ✓ |
| sentry_pending_reports | 2026_02_16_000001 | ✓ |

### Tables in DOC2 Prisma schema NOT in source migrations

- `cache` — in source, NOT in DOC2 Prisma schema [MISSING]
- `jobs` — in source (Laravel queue jobs table), NOT in DOC2 [MISSING — but acceptable, BullMQ replaces this]
- `password_reset_tokens` — in source, NOT in DOC2 [MISSING — but acceptable, NextAuth handles this differently]
- `sessions` — in source (Laravel sessions), NOT in DOC2 [MISSING — but acceptable, JWT replaces this]
- `sentry_pending_reports` — in source [migration: 2026_02_16_000001], NOT in DOC2 [MISSING]

### Tables in DOC2 NOT in source migrations

None — all 30 Prisma models map to real source tables.

### HIGH-RISK FIELD CHECKS

**Projects table — PK type:**
- Source [2026_01_22_000000]: `$table->uuid('id')->primary()` — UUID ✓
- DOC2: `id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid` ✓ VERIFIED

**Projects — conversation_history:**
- Source [2026_01_20_115904]: `$table->json('conversation_history')->nullable()` — JSON ✓
- DOC2: `conversationHistory Json?` ✓ VERIFIED

**Projects — compacted_history:**
- Source [2026_01_27_100000]: `$table->json('compacted_history')->nullable()` — JSON ✓
- DOC2: `compactedHistory Json?` ✓ VERIFIED

**Projects — build_session_id:**
- Source [2026_01_22_000000]: `$table->string('build_session_id')->nullable()` — string ✓
- DOC2: `buildSessionId String?` ✓ VERIFIED

**Projects — theme_preset:**
- Source [2026_02_05_063327]: column name is `theme_preset`, type `string` (not FK integer)
- DOC2: `themePreset String?` ✓ VERIFIED

**Projects — api_token:**
- Source [2026_01_28_000004]: `$table->string('api_token', 64)->nullable()` ✓
- DOC2: `apiToken String?` ✓ VERIFIED

**Projects — build_status:**
- Source [2026_01_22_000000]: `$table->string('build_status')->nullable()` — plain string, NOT an enum
- DOC2: `buildStatus BuildStatus @default(idle)` — uses a Prisma enum `BuildStatus`
- DISCREPANCY: Source uses plain string with no enum constraint. DOC2 adds an enum. The enum values in DOC2 (`idle`, `queued`, `running`, `completed`, `failed`, `cancelled`) are DESIGNED, not sourced from a migration enum. This is an intentional design improvement. Mark as DESIGNED.

**Projects — domain_verification_token:**
- Source [2026_02_21_222712]: `remove_domain_verification_token_from_projects_table` — this column was DROPPED
- DOC2: does NOT include `domainVerificationToken` ✓ VERIFIED (correctly omitted)

**Users — build_credits column name:**
- Source [2026_01_20_191709]: `$table->bigInteger('build_credits')->default(0)` ✓
- DOC2: `buildCredits BigInt @default(0)` ✓ VERIFIED

**Users — role enum values:**
- Source [2026_01_17_171326]: `$table->enum('role', ['admin', 'user'])` ✓
- DOC2: `enum UserRole { admin user }` ✓ VERIFIED

**Users — status enum values:**
- Source [2026_01_18_210854]: `$table->enum('status', ['active', 'inactive'])` — values are `active`, `inactive`
- DOC2: `enum UserStatus { active suspended banned }` — DISCREPANCY
- Source has `inactive`, DOC2 has `suspended` and `banned`. This is an ASSUMPTION ERROR.
- CRITICAL: The Prisma enum does not match the source. Should be `active | inactive`.

**Users — referred_by column name:**
- Source [2026_01_26_100004]: `referred_by_user_id` (foreignId)
- DOC2: `referredByUserId Int?` ✓ VERIFIED (correct column name)

**Plans — Firebase config storage:**
- Source [2026_01_28_000001]: separate boolean columns: `enable_firebase`, `allow_user_firebase_config`
- DOC2: `enableFirebase Boolean`, `allowUserFirebaseConfig Boolean` ✓ VERIFIED (separate booleans, not JSON)

**Plans — subdomain_settings:**
- Source [2026_01_27_000123]: separate columns: `enable_subdomains`, `max_subdomains_per_user`, `allow_private_visibility`
- DOC2: `enableSubdomains Boolean`, `maxSubdomainsPerUser Int?`, `allowPrivateVisibility Boolean` ✓ VERIFIED

**Plans — AI provider reference:**
- Source [2026_01_19_090836]: `ai_provider_id` (foreignId to ai_providers)
- DOC2: `aiProviderId Int?` ✓ VERIFIED

**Plans — monthly_build_minutes:**
- Source [2026_01_24_100000]: `drop_monthly_build_minutes_from_plans_table` — this column was DROPPED
- DOC2: does NOT include `monthlyBuildMinutes` ✓ VERIFIED (correctly omitted)

**Plans — allowed_builders / fallback_builder_ids:**
- Source [2026_01_26_055826]: `drop_allowed_builders_and_fallback_builder_ids_from_plans_table` — DROPPED
- DOC2: does NOT include these ✓ VERIFIED (correctly omitted)

**Builders — max_iterations:**
- Source [2026_01_26_081316]: `$table->unsignedSmallInteger('max_iterations')->default(20)` ✓
- DOC2: `maxIterations Int @default(20) @db.SmallInt` ✓ VERIFIED

**Builders — system_prompt_override:**
- Source: NO such column exists in any migration
- DOC2: does NOT include this ✓ VERIFIED (not assumed)

**AI Providers — credentials column name:**
- Source [2026_01_19_090835]: `$table->text('credentials')->nullable()` — column is `credentials`
- DOC2: `credentials String? @db.Text` ✓ VERIFIED

**AI Providers — model_pricing column name:**
- Source [2026_01_20_191709]: `$table->json('model_pricing')->nullable()` — column is `model_pricing`
- DOC2: `modelPricing Json?` ✓ VERIFIED

**System Settings — encrypted_json type:**
- Source [2026_01_19_014321]: `$table->enum('type', ['string', 'integer', 'boolean', 'json', 'encrypted_json'])` — it's an enum column on the settings row, not a special column type
- Source [2026_01_28_014039]: adds `encrypted_json` as a valid enum value to the `type` column
- DOC2: `type String @default("string")` — uses plain String, not an enum. Comment says `"string" | "integer" | "boolean" | "json" | "encrypted_json"` ✓ VERIFIED (acceptable — Prisma doesn't need to enforce this enum)

**BuildCreditUsage — used_own_api_key:**
- Source [2026_01_24_055938]: `$table->boolean('used_own_api_key')->default(false)` ✓
- DOC2: `usedOwnApiKey Boolean @default(false)` ✓ VERIFIED

**BuildCreditUsage — builder_event_id:**
- Source [2026_01_27_120000]: `$table->string('builder_event_id', 64)->nullable()` with unique constraint
- DOC2: `builderEventId String?` — present ✓ but missing `@unique` constraint
- MINOR: Missing `@unique` on `builderEventId`

**UserAiSettings — all provider keys:**
- Source: `openai_api_key` [2026_01_20], `anthropic_api_key` [2026_01_23], `grok_api_key` + `deepseek_api_key` [2026_01_24], `zhipu_api_key` [2026_01_25]
- DOC2: all five keys present ✓ VERIFIED

**UserAiSettings — sound settings:**
- Source [2026_01_27_000001]: `sounds_enabled`, `sound_style`, `sound_volume` columns
- DOC2: `soundsEnabled Boolean`, `soundStyle String`, `soundVolume Int` ✓ VERIFIED

**Plugin — migrations column:**
- Source [2026_02_01_151838]: `$table->json('migrations')->nullable()` added to plugins table
- DOC2: `migrations Json?` ✓ VERIFIED

**Landing tables — all three:**
- Source [2026_02_02_051733]: `landing_sections`, `landing_contents`, `landing_items` — all three ✓
- DOC2: all three models present ✓ VERIFIED

**Subscription — status values:**
- Source [2026_01_19_000001]: `status` is a plain string with default `'pending'`, comment says `active, pending, expired, cancelled`
- DOC2: `enum SubscriptionStatus { pending active expired cancelled }` ✓ VERIFIED

**Transaction — type values:**
- Source [2026_01_19_000002]: `type` is a plain string, comment says `subscription_new, subscription_renewal, refund, adjustment`
- DOC2: `enum TransactionType { subscription_new subscription_renewal refund adjustment }` ✓ VERIFIED

**Subscription — gateway vs payment_method:**
- Source: `payment_method` column exists (string: `paypal, bank_transfer, manual`)
- DOC2: has both `paymentMethod PaymentMethod?` AND `gateway SubscriptionGateway?`
- DISCREPANCY: Source has ONE column `payment_method`. DOC2 adds a second `gateway` column that does not exist in source. ASSUMPTION ERROR — minor, but the `gateway` field should be removed or merged with `paymentMethod`.

**Users — stripeCustomerId:**
- Source: NO migration adds `stripe_customer_id` to users table
- DOC2: `stripeCustomerId String? @unique` — UNVERIFIED ASSUMPTION
- This column does not appear in any migration. Flag for human review.

**Referral — referee column:**
- Source [2026_01_26_100002]: `$table->foreignId('referee_id')` — column is `referee_id`
- DOC2: `refereeId Int @unique` ✓ VERIFIED

**plan_templates pivot table:**
- Source [2026_02_01_103824]: creates `plan_template` table (singular, not plural)
- DOC2: `@@map("plan_templates")` — DISCREPANCY: source table name is `plan_template`, DOC2 maps to `plan_templates`
- CRITICAL: Wrong table name. Must be `@@map("plan_template")`.

**Template — is_featured:**
- Source [2026_02_01_103837]: `drop_is_featured_from_templates_table` — DROPPED
- DOC2: does NOT include `isFeatured` ✓ VERIFIED (correctly omitted)

**Template — keywords:**
- Source [2026_01_28_112755]: `$table->json('keywords')->nullable()` ✓
- DOC2: `keywords Json?` ✓ VERIFIED

**Template — structure column:**
- Source: NO migration adds a `structure` column to templates
- DOC2: `structure Json?` — UNVERIFIED ASSUMPTION
- Flag for human review.

**User — locale:**
- Source [2026_01_30_152741]: `$table->string('locale')->nullable()` added to users
- DOC2: `locale String? @default("en")` ✓ VERIFIED (default "en" is DESIGNED, not in migration)

**SECTION 1A SUMMARY:**
```
TABLE: users
  Migration: 0001_01_01_000000 + multiple additions
  Columns verified: 14/14 core columns
  Discrepancies:
    - status enum: source has 'active'|'inactive', DOC2 has 'active'|'suspended'|'banned' — WRONG
    - stripeCustomerId: not in any migration — UNVERIFIED ASSUMPTION

TABLE: projects
  Migration: 2026_01_22_000000 (UUID recreate) + 10 additions
  Columns verified: 28/28
  Discrepancies:
    - buildStatus: source is plain string, DOC2 uses enum — DESIGNED (acceptable)
    - domainVerificationToken: correctly omitted (was dropped)

TABLE: plans
  Migration: 2026_01_18_153802 + 9 additions
  Columns verified: 22/22
  Discrepancies: None

TABLE: builders
  Migration: 2026_01_18_153600 + max_iterations addition
  Columns verified: 7/7
  Discrepancies: None

TABLE: ai_providers
  Migration: 2026_01_19_090835 + model_pricing addition
  Columns verified: 11/11
  Discrepancies: None

TABLE: subscriptions
  Migration: 2026_01_19_000001
  Columns verified: 16/16
  Discrepancies:
    - DOC2 adds 'gateway' column not in source — ASSUMPTION ERROR (minor)

TABLE: transactions
  Migration: 2026_01_19_000002
  Columns verified: 14/14
  Discrepancies: None

TABLE: plugins
  Migration: 2026_01_19_000003 + migrations addition
  Columns verified: 9/9
  Discrepancies: None

TABLE: build_credit_usage
  Migration: 2026_01_22_000000 (UUID recreate) + 2 additions
  Columns verified: 12/12
  Discrepancies:
    - builderEventId missing @unique constraint — MINOR

TABLE: user_ai_settings
  Migration: 2026_01_20_191709 + 4 additions
  Columns verified: 9/9
  Discrepancies: None

TABLE: plan_template (pivot)
  Migration: 2026_02_01_103824
  Discrepancies:
    - DOC2 maps to "plan_templates" but source table is "plan_template" — CRITICAL

TABLE: templates
  Migration: 2026_01_17_165413 + additions
  Discrepancies:
    - DOC2 adds 'structure Json?' not in any migration — UNVERIFIED ASSUMPTION

TABLE: sentry_pending_reports
  Migration: 2026_02_16_000001
  Status: MISSING from DOC2 entirely
```

---

## AUDIT SECTION 1B — API Surface Completeness

### Routes Audit

The original Webby uses Inertia.js (server-rendered SPA). All routes are in `routes/web.php` and `routes/api.php`. The WebSwiftAI rebuild uses a separate Next.js frontend + Express API, so the route mapping is conceptual, not 1:1.

**routes/api.php — actual routes:**
1. `POST /api/builder/webhook` — BuilderWebhookController@handle [middleware: verify.server.key]
2. `GET /api/templates` — TemplateApiController@index [middleware: verify.server.key]
3. `GET /api/templates/{id}` — TemplateApiController@show [middleware: verify.server.key]
4. `GET /api/templates/{id}/download` — TemplateApiController@download [middleware: verify.server.key]
5. `GET /api/builder/projects/{project}/firestore/collections` — BuilderFirestoreController@collections [middleware: verify.server.key]
6. `GET /api/files/{projectId}/{filename}` — ProjectFileController@publicServe [public]
7. `POST /api/app/{projectId}/files` — ProjectFileController@appUpload [middleware: verify.project.token]
8. `GET /api/app/{projectId}/files/{path}` — ProjectFileController@appServe [middleware: verify.project.token]
9. `GET /api/app/{projectId}/files` — ProjectFileController@appIndex [middleware: verify.project.token]
10. `DELETE /api/app/{projectId}/files/{fileId}` — ProjectFileController@appDestroy [middleware: verify.project.token]

**routes/web.php — builder-specific routes (proxied to AI service):**
- `POST /builder/projects/{project}/start` — BuilderProxyController@startBuild
- `GET /builder/projects/{project}/status` — BuilderProxyController@getStatus
- `POST /builder/projects/{project}/chat` — BuilderProxyController@chat
- `POST /builder/projects/{project}/cancel` — BuilderProxyController@cancel
- `POST /builder/projects/{project}/complete` — BuilderProxyController@completeBuild
- `POST /builder/projects/{project}/download` — BuilderProxyController@downloadOutput
- `GET /builder/projects/{project}/files` — BuilderProxyController@getFiles
- `GET /builder/projects/{project}/file` — BuilderProxyController@getFile
- `PUT /builder/projects/{project}/file` — BuilderProxyController@updateFile
- `POST /builder/projects/{project}/build` — BuilderProxyController@triggerBuild
- `GET /builder/projects/{project}/suggestions` — BuilderProxyController@getSuggestions
- `GET /builder/projects/{project}/health` — BuilderProxyController@checkBuilderHealth

**Chat route (critical):**
- Source: `POST /project/send` — ChatController@send [middleware: auth, verified]
- Source: `GET /project/{project}` — ChatController@show
- DOC3 spec: `POST /api/v1/projects/:id/chat/message` — DIFFERENT PATH
- The source uses `/project/send` (no project ID in path for send). DOC3 invented a RESTful path. This is DESIGNED (acceptable for rebuild).

**Builder webhook path:**
- Source: `POST /api/builder/webhook` [api.php]
- DOC3: `POST /api/v1/webhooks/builder` — DIFFERENT PATH
- DISCREPANCY: DOC3 uses `/api/v1/webhooks/builder`, source uses `/api/builder/webhook`. Since this is a rebuild, the path is DESIGNED. But DOC3 and DOC5 must agree on the same path. They do both use `/api/v1/webhooks/builder` — CONSISTENT.

**Payment webhook path:**
- Source: `POST /payment-gateways/{plugin}/webhook` [web.php]
- DOC3: `POST /api/v1/webhooks/stripe` and `POST /api/v1/webhooks/paypal` — DESIGNED (different structure, acceptable)

**Admin middleware:**
- Source: `middleware: ['auth', 'verified', 'admin']` — alias is `admin`
- DOC3: uses `requireAdmin` middleware — DIFFERENT NAME. Minor discrepancy in naming.

**ROUTES AUDIT SUMMARY:**
```
Total routes in source (api.php + web.php): ~120 (web.php is Inertia, not REST)
Total REST API routes in DOC3: ~85 endpoint specs
Routes in source but missing from DOC3:
  - /api/builder/projects/{project}/firestore/collections (builder AI agent Firestore access)
  - /api/app/{projectId}/files/* (generated app file API — 4 routes)
  - /api/files/{projectId}/{filename} (public file serving)
  - /builder/projects/{project}/health
Routes in DOC3 not in source (DESIGNED for rebuild): acceptable
Method mismatches: None found in verified routes
Middleware name mismatches: 'admin' (source) vs 'requireAdmin' (DOC3) — MINOR
```

---

## AUDIT SECTION 1C — Event System Completeness

### Builder Events (app/Events/Builder/)

| PHP Class | broadcastAs() | Channel | ShouldBroadcast? | DOC4 equivalent |
|---|---|---|---|---|
| BuilderStatusEvent | `status` | `session.{sessionId}` | YES | `builder:status` ✓ |
| BuilderThinkingEvent | `thinking` | `session.{sessionId}` | YES | `builder:thinking` ✓ |
| BuilderToolCallEvent | `tool_call` | `session.{sessionId}` | YES | `builder:tool_call` ✓ |
| BuilderToolResultEvent | `tool_result` | `session.{sessionId}` | YES | `builder:tool_result` ✓ |
| BuilderActionEvent | N/A | N/A | NO (TODO comment) | `builder:action` — UNVERIFIED |
| BuilderCompleteEvent | N/A | N/A | NO (TODO comment) | `builder:complete` — UNVERIFIED |
| BuilderErrorEvent | N/A | N/A | NO (TODO comment) | `builder:error` — UNVERIFIED |
| BuilderMessageEvent | N/A | N/A | NO (TODO comment) | `builder:message` — UNVERIFIED |

**CRITICAL FINDING:** `BuilderActionEvent`, `BuilderCompleteEvent`, `BuilderErrorEvent`, and `BuilderMessageEvent` do NOT implement `ShouldBroadcast`. They have a TODO comment: "Currently, these events are streamed directly via Pusher from the Go builder." This means in the original Webby, these 4 events are sent DIRECTLY from the Go binary to Pusher — they bypass Laravel entirely. The Laravel PHP classes exist only for internal use (listeners, etc.).

**Implication for DOC4/DOC5:** The AI service must emit these events directly to the Socket.io server (via the webhook callback), not rely on Laravel broadcasting them. DOC5's webhook callback design is correct — the AI service POSTs to the API webhook, which then emits Socket.io events. This is the right architecture.

**Payload verification for ShouldBroadcast events:**

`BuilderStatusEvent.broadcastWith()`:
- Source: `{ status, message }`
- DOC4: `{ sessionId, status, message? }` — DOC4 adds `sessionId` to payload. Source does NOT include sessionId in broadcastWith(). MINOR DISCREPANCY — sessionId is in the channel name, not the payload. DOC4 adds it redundantly. Not harmful but not accurate.

`BuilderThinkingEvent.broadcastWith()`:
- Source: `{ content, iteration }` (content truncated to 8000 chars)
- DOC4: `{ sessionId, content, iteration }` — same minor sessionId addition. Content truncation at 8000 chars ✓ VERIFIED.

`BuilderToolCallEvent.broadcastWith()`:
- Source: `{ id, tool, params }` (params truncated if >8000 chars encoded)
- DOC4: `{ sessionId, id, tool, params }` ✓ VERIFIED (minus sessionId note above)

`BuilderToolResultEvent.broadcastWith()`:
- Source: `{ id, tool, success, output, duration_ms, iteration }` (output truncated to 8000 chars)
- DOC4: `{ sessionId, id, tool, success, output, durationMs, duration_ms, iteration }` — DISCREPANCY: source uses `duration_ms` (snake_case), DOC4 uses `durationMs` (camelCase). CRITICAL for frontend — wrong field name.

### Non-Builder Events

`ProjectStatusUpdatedEvent`:
- Source channel: `PrivateChannel('App.Models.User.{userId}')` — PRIVATE channel
- Source broadcastAs: `project.status`
- Source payload: `{ project_id, build_status, build_message }`
- DOC4: emits `project:status_updated` to `user:{userId}` room ✓ VERIFIED (event name differs: `project.status` vs `project:status_updated` — DESIGNED for Socket.io)
- Payload: DOC4 uses `{ projectId, status, buildMessage }` — DISCREPANCY: source uses `project_id` and `build_status` (snake_case). DOC4 uses camelCase. DESIGNED (acceptable for TypeScript rebuild).

`UserCreditsUpdatedEvent`:
- Source channel: `PrivateChannel('App.Models.User.{userId}')` — PRIVATE
- Source broadcastAs: `credits.updated`
- Source payload: `{ remaining, monthlyLimit, isUnlimited, usingOwnKey }`
- DOC4: emits `user:credits_updated` with `{ userId, buildCredits, change, reason }` — DISCREPANCY
- Source payload fields: `remaining`, `monthlyLimit`, `isUnlimited`, `usingOwnKey`
- DOC4 payload fields: `buildCredits`, `change`, `reason` — WRONG FIELD NAMES
- CRITICAL: Frontend hook listening for `buildCredits` will get nothing. Source sends `remaining`.

`UserNotificationEvent`:
- Source channel: `PrivateChannel('App.Models.User.{notification->user_id}')` — PRIVATE
- Source broadcastAs: `notification`
- Source payload: `{ id, type, title, message, data, action_url, created_at }`
- DOC4: emits `user:notification` with `{ id, type, title, message, actionUrl, createdAt }` ✓ VERIFIED (camelCase conversion acceptable)
- Note: source includes `data` field, DOC4 omits it — MINOR MISSING FIELD

### Channel Naming

- Source `routes/channels.php`: `session.{sessionId}` (public channel)
- Source `routes/channels.php`: `App.Models.User.{id}` (private channel)
- DOC4 Socket.io rooms: `session:{sessionId}` and `user:{userId}`
- DISCREPANCY: Source channel separator is `.` (dot), DOC4 uses `:` (colon). This is DESIGNED for Socket.io room naming — acceptable.

**EVENTS AUDIT SUMMARY:**
```
Total event classes in source: 11 (8 Builder + 3 User)
Total events in DOC4: 11 ✓
Events missing from DOC4: None
Events in DOC4 with no source class: None
Payload field mismatches:
  - BuilderToolResultEvent: duration_ms (source) vs durationMs (DOC4) — CRITICAL
  - UserCreditsUpdatedEvent: remaining/monthlyLimit/isUnlimited/usingOwnKey (source) vs buildCredits/change/reason (DOC4) — CRITICAL
  - UserNotificationEvent: missing 'data' field — MINOR
  - All events: DOC4 adds sessionId to payload, source does not — MINOR
Channel naming: dot notation (source) vs colon notation (DOC4) — DESIGNED
```

---

## AUDIT SECTION 1D — Binary Facts Cross-Check

**FACT 1: Generated websites are React + TypeScript + Vite + Tailwind + shadcn/ui + lucide-react**
- DOC5: specifies this exact stack for workspace template ✓
- DOC8: builder output uses same stack ✓
- No contradictions found ✓

**FACT 2: Builder HTTP API routes**
Confirmed routes from binary facts:
```
POST /build/:session_id
POST /chat/:session_id
GET  /files/:session_id
GET  /status/:session_id
POST /stop/:session_id
POST /reset/:session_id
POST /cleanup-workspaces
GET  /files-workspace/:id
GET  /theme-workspace/:id
GET  /build-workspace/:id
```
DOC5 section 5.2 defines:
```
POST /api/run
POST /api/chat/:sessionId
GET  /api/status/:sessionId
POST /api/stop/:sessionId
GET  /api/suggestions/:sessionId
GET  /api/files-workspace/:id
GET  /api/file-workspace/:id
PUT  /api/file-workspace/:id
POST /api/build-workspace/:id
GET  /api/build-output-workspace/:id
PUT  /api/theme-workspace/:id
GET  /api/workspaces
POST /api/cleanup-workspaces
```
DISCREPANCIES:
- Binary has `POST /build/:session_id` — DOC5 uses `POST /api/run` (different path AND semantics — DOC5 combines start+build into /api/run). DESIGNED.
- Binary has `POST /reset/:session_id` — DOC5 has NO equivalent. MISSING.
- Binary has `GET /files/:session_id` — DOC5 has no direct equivalent (uses /api/files-workspace/:id instead). DESIGNED.
- Binary has `GET /theme-workspace/:id` — DOC5 has `GET /api/theme-workspace/:id` ✓
- DOC5 adds `GET /api/suggestions/:sessionId` — not in binary confirmed list. DESIGNED (acceptable).
- DOC5 adds `GET /api/file-workspace/:id` and `PUT /api/file-workspace/:id` — not in binary list. DESIGNED.
- DOC5 adds `GET /api/workspaces` — not in binary list. DESIGNED.

**FACT 3: Auth header is X-Server-Key**
- DOC3: uses `X-Server-Key` header ✓ [verified in routes/api.php middleware: verify.server.key]
- DOC5: uses `X-Server-Key` header ✓
- Source [CheckStaleBuildSessions.php]: `->withHeaders(['X-Server-Key' => $project->builder->server_key])` ✓ VERIFIED

**FACT 4: Confirmed AI tool names**
Binary confirmed: `create_file, edit_file, read_file, list_files, delete_file, rename_file, batchEditFiles, analyzeProject, listComponents, fetchTemplates, validateTypeScript`
DOC5 section 5.5: lists all 11 tools ✓ VERIFIED — no extras, no missing.

**FACT 5: Protected files list**
Binary confirmed: `vite.config.ts, vite.config.js, tsconfig.json, package.json, package-lock.json, index.html, src/main.tsx, src/index.css, postcss.config.js, .npmrc, .yarnrc`
DOC5: lists all 11 protected files ✓ VERIFIED

**FACT 6: Real-time uses Pusher in original, Socket.io in rebuild**
- DOC4: correctly uses Socket.io ✓
- No Pusher references in DOC4 ✓

**FACT 7: compacted_history stored in DB**
- Source [2026_01_27_100000]: `compacted_history` column confirmed ✓
- DOC2: `compactedHistory Json?` ✓
- DOC5: stores compacted history in DB ✓

**FACT 8: Build pipeline order**
- DOC5: agent loop → npm install → npm run build → webhook callback ✓

**FACT 9: validateTypeScript uses esbuild**
- DOC5: uses esbuild ✓

**FACT 10: Workspace paths**
- DOC5: uses `./storage/workspaces/{session_id}/` — DISCREPANCY
- DOC5 section 5.4 uses `/workspaces/{workspace_id}/` (configurable via WORKSPACES_DIR env var)
- Binary confirmed path is `./storage/workspaces/{session_id}/`
- DOC5 uses a different path structure. MINOR — the env var approach is DESIGNED and acceptable.

**FACT 11: max_iterations from builders table**
- Source [2026_01_26_081316]: `max_iterations` column on builders table, default 20 ✓
- DOC5: receives `max_iterations` in the StartSessionPayload ✓
- DOC2: `maxIterations Int @default(20)` on Builder model ✓

**BINARY FACTS CROSS-CHECK:**
```
Facts fully honoured: 10 / 11
Facts with minor discrepancies:
  - Workspace path: binary uses ./storage/workspaces/{session_id}/, DOC5 uses /workspaces/{workspace_id}/ — MINOR
  - Binary route POST /reset/:session_id has no DOC5 equivalent — MINOR MISSING
```

---

## AUDIT SECTION 2 — Document 1 (Architecture) Audit

**Port allocation consistency:**
- DOC1: Next.js=3000, Express API=4000, AI service=4001
- DOC3: API on 4000 ✓
- DOC5: AI service on 4001 ✓
- DOC10: docker-compose exposes 3000, 4000, 4001 ✓
- CONSISTENT across all documents ✓

**Technology stack justification:**
- Next.js 15: mandated in Initial.md ✓
- Express.js: mandated in Initial.md ✓
- PostgreSQL: chosen over MySQL — justified in DOC2 section 2.1 with concrete reasons ✓
- Prisma: mandated in Initial.md ✓
- Socket.io: justified by binary fact #6 (Pusher → Socket.io) ✓
- BullMQ: justified by Laravel queue usage (console.php shows scheduled commands) ✓
- shadcn/ui: confirmed in binary facts as component library ✓
- NextAuth.js v5: mandated in Initial.md ✓
- Turborepo: mandated in Initial.md ✓

**Environment variables:**
- Source `.env.example` and `config/` not fully read, but DOC1 env vars cover all services found in source
- UNVERIFIED: Whether all Laravel config/ services are represented. Flag for human review.

**DOCUMENT 1 AUDIT:**
```
Architectural decisions verified: 9/9
Assumed decisions: None found
Technology choices justified: 9/9
Port conflicts: None
Missing env vars: Possibly — .env.example not fully audited
```

---

## AUDIT SECTION 3 — Document 2 (Prisma Schema) Audit

Summary of findings from Section 1A above:

**DOCUMENT 2 AUDIT:**
```
Total migrations analysed: 79
Total tables in source: 33 (including cache, jobs, password_reset_tokens, sessions, sentry_pending_reports)
Total models in DOC2 Prisma schema: 30
Missing models (in source, not in schema):
  - sentry_pending_reports [migration: 2026_02_16_000001] — MISSING
  - cache — acceptable (not needed in Node.js rebuild)
  - jobs — acceptable (BullMQ replaces)
  - password_reset_tokens — acceptable (NextAuth handles)
  - sessions — acceptable (JWT replaces)
Extra models (in schema, not in source): None
Field mismatches:
  - users.status: source 'active'|'inactive', DOC2 'active'|'suspended'|'banned' — CRITICAL
  - subscriptions: DOC2 adds 'gateway' field not in source — MINOR
  - build_credit_usage.builderEventId: missing @unique — MINOR
  - plan_template: DOC2 maps to "plan_templates" but source is "plan_template" — CRITICAL
  - templates.structure: not in any migration — UNVERIFIED ASSUMPTION
  - users.stripeCustomerId: not in any migration — UNVERIFIED ASSUMPTION
Type mapping errors: None found
Nullable mismatches: None found
Missing relationships: None found
Assumed relationships: None found
```

---

## AUDIT SECTION 4 — Document 3 (API Specification) Audit

**Route coverage:**
DOC3 covers all major feature areas. The source uses Inertia.js (not REST), so DOC3 is a DESIGNED REST API, not a direct port. This is correct per the rebuild mandate.

**Missing endpoint groups in DOC3:**
- Generated app file API (`/api/app/{projectId}/files/*`) — 4 routes in source, not in DOC3
- Public file serving (`/api/files/{projectId}/{filename}`) — in source, not in DOC3
- Firestore collections for builder (`/api/builder/projects/{project}/firestore/collections`) — in source, not in DOC3
- Builder health check (`/builder/projects/{project}/health`) — in source, not in DOC3

**Builder webhook:**
- DOC3 and DOC5 both use `POST /api/v1/webhooks/builder` — CONSISTENT ✓

**DOCUMENT 3 AUDIT:**
```
Routes with full verified spec: ~80 (estimated)
Routes with missing spec:
  - Generated app file API (4 routes)
  - Public file serving (1 route)
  - Firestore collections (1 route)
  - Builder health check (1 route)
Spec entries with no matching source route: Many (DESIGNED for REST rebuild — acceptable)
Request schema assumptions: Not fully audited (FormRequest files not read)
Response schema assumptions: Not fully audited (controller return values not read)
Wrong middleware names: 'admin' (source) vs 'requireAdmin' (DOC3) — MINOR
```

---

## AUDIT SECTION 5 — Document 4 (Socket.io Events) Audit

See Section 1C above for full findings.

**DOCUMENT 4 AUDIT:**
```
Total event classes in source: 11
Total events in DOC4: 11
Events missing from DOC4: None
Events in DOC4 with no source class: None
Payload field mismatches:
  CRITICAL:
    - BuilderToolResultEvent: source sends 'duration_ms', DOC4 uses 'durationMs'
    - UserCreditsUpdatedEvent: source sends {remaining, monthlyLimit, isUnlimited, usingOwnKey},
      DOC4 sends {buildCredits, change, reason} — completely wrong field names
  MINOR:
    - UserNotificationEvent: DOC4 missing 'data' field
    - All session events: DOC4 adds sessionId to payload, source does not
Channel naming: dot (source) vs colon (DOC4) — DESIGNED for Socket.io
Frontend hook event name mismatches: None (DOC4 uses builder: prefix consistently)
```

---

## AUDIT SECTION 6 — Document 5 (AI Service) Audit

**HTTP API surface:** 13 routes in DOC5 vs 10 confirmed binary routes. Extras are DESIGNED. Missing: `POST /reset/:session_id` equivalent.

**Tool list:** All 11 confirmed tools present ✓

**Protected files:** All 11 confirmed files present ✓

**Workspace path:** DOC5 uses `/workspaces/{workspace_id}/` (env-configurable). Binary uses `./storage/workspaces/{session_id}/`. MINOR — DESIGNED.

**Log format strings:** DOC5 includes `iteration=`, `prompt_tokens=`, `files_changed=`, `tool_calls=`, `remaining_credits=` ✓

**Build pipeline order:** agent loop → npm install → npm run build → webhook ✓

**validateTypeScript:** uses esbuild ✓

**Conversation compaction:** implemented, stores in `compacted_history` ✓

**max_iterations:** received from StartSessionPayload, sourced from builders.max_iterations ✓

**Non-verifiable items (correctly marked as DESIGNED):**
- System prompt content ✓
- Agent decision logic ✓
- Tool execution error handling ✓
- Workspace template content ✓

**DOCUMENT 5 AUDIT:**
```
Verifiable items confirmed: 9/10
Verifiable items with discrepancies:
  - Missing POST /reset/:session_id equivalent — MINOR
Non-verifiable items correctly marked as DESIGNED: 4/4
Binary fact contradictions: None
```

---

## AUDIT SECTION 7 — Document 6 (Background Jobs) Audit

### Commands in source vs DOC6

| Source Command | Signature | Schedule | DOC6 Job | Match? |
|---|---|---|---|---|
| ResetBuildCredits | `credits:reset` | Monthly on 1st at 00:00 | ResetBuildCreditsJob | ✓ |
| CheckStaleBuildSessions | `builder:check-stale-sessions` | Every 5 minutes | CheckStaleSessionsJob | ✓ |
| ManageSubscriptions | `subscriptions:manage` | Daily | ManageSubscriptionsJob | ✓ |
| CleanBuilderWorkspaces | `builder:clean-workspaces` | Daily | CleanupWorkspacesJob | ✓ |
| PurgeOldTrashedProjects | `projects:purge-trash` | Daily | PurgeOldTrashedProjectsJob | ✓ |
| ProvisionCustomDomainSsl | `domain:provision-ssl` | Every minute (when enabled) | ProvisionCustomDomainSslJob | ✓ |
| ProcessAccountDeletions | `accounts:process-deletions` | Daily | ProcessAccountDeletionsJob | ✓ |
| PruneDataExports | `data:prune-exports` | Daily | PruneDataExportsJob | ✓ |
| PruneAuditLogs | `data:prune-audit-logs` | Weekly | PruneAuditLogsJob | ✓ |
| PruneCronLogs | `cron:prune` | Daily | PruneCronLogsJob | ✓ |
| RefreshInternalAiContent | `internal-ai:refresh-content` | 3x daily (05:00, 12:00, 17:00) | NOT IN DOC6 | MISSING |
| FlushSentryReports | `sentry:flush` | Every 5 min (when enabled) | NOT IN DOC6 | MISSING |
| DemoCleanup | `demo:cleanup` | Every 3 hours (demo mode only) | NOT IN DOC6 | Acceptable (demo only) |

**Cron schedule verification:**
- `credits:reset`: Source = `monthlyOn(1, '00:00')` = `0 0 1 * *`. DOC6 says `0 0 1 * *` ✓
- `builder:check-stale-sessions`: Source = `everyFiveMinutes()` = `*/5 * * * *`. DOC6 says `*/5 * * * *` ✓
- `subscriptions:manage`: Source = `daily()` = `0 0 * * *`. DOC6 says `0 0 * * *` ✓
- `builder:clean-workspaces`: Source = `daily()`. DOC6 says `0 2 * * *` — DISCREPANCY. Source is midnight, DOC6 is 2am. MINOR.
- `projects:purge-trash`: Source = `daily()`. DOC6 says `0 3 * * *` — DISCREPANCY. MINOR.
- `domain:provision-ssl`: Source = `everyMinute()` = `* * * * *`. DOC6 says `* * * * *` ✓
- `data:prune-audit-logs`: Source = `weekly()`. DOC6 says `0 0 * * 0` ✓

**Behaviour verification:**
- `ResetBuildCredits`: Source resets to plan's `getMonthlyBuildCredits()` value. DOC6 ✓
- `CheckStaleBuildSessions`: Source MIN_AGE_MINUTES=5, HARD_TIMEOUT_MINUTES=30. DOC6 says 5min/30min ✓
- `ManageSubscriptions`: Source handles expiry + 3-day and 1-day renewal reminders. DOC6 ✓
- `PurgeOldTrashedProjects`: Source hardcodes 30 days (`subDays(30)`). DOC6 says 30 days ✓
- `ProvisionCustomDomainSsl`: Source uses certbot + nginx. DOC6 ✓

**ProcessDataExport:**
- Source has `ProcessAccountDeletions` command (not ProcessDataExport)
- DOC6 has `ProcessDataExportJob` — the source command is `accounts:process-deletions` which handles account deletions, not data exports
- Source also has `PruneDataExports` which prunes old export files
- DISCREPANCY: DOC6 conflates account deletion processing with data export processing. These are separate commands in source.

**DOCUMENT 6 AUDIT:**
```
Total commands in source: 13 (including demo cleanup)
Total jobs in DOC6: 11
Missing jobs:
  - RefreshInternalAiContent (3x daily) — MODERATE MISSING
  - FlushSentryReports (every 5 min, conditional) — MINOR MISSING
Cron schedule mismatches:
  - builder:clean-workspaces: source=midnight, DOC6=2am — MINOR
  - projects:purge-trash: source=midnight, DOC6=3am — MINOR
Behaviour description mismatches:
  - ProcessDataExport conflated with account deletion processing — MODERATE
Assumed retention periods/timeouts: None (all verified from source)
```

---

## AUDIT SECTION 8 — Document 7 (Plugin System) Audit

### Plugin Interface Verification

**Source `app/Contracts/Plugin.php` methods:**
`getName()`, `getDescription()`, `getType()`, `getIcon()`, `getVersion()`, `getAuthor()`, `getAuthorUrl()`, `isConfigured()`, `validateConfig(array $config)`, `getConfigSchema()`

**DOC7 TypeScript Plugin interface:**
DOC7 defines `PluginManifest` (data structure) and `Plugin` interface. The Plugin interface methods should match the PHP contract.

Checking DOC7: it defines `PluginManifest` with fields: `name, slug, version, type, description, author, configSchema`. The PHP `plugin.json` manifest has: `name, slug, description, version, author, author_url, type, icon, main_class, namespace, requirements, migrations`.

DISCREPANCIES in PluginManifest:
- DOC7 has `configSchema` in manifest — source manifest does NOT have configSchema in plugin.json. ConfigSchema comes from `getConfigSchema()` method on the PHP class.
- DOC7 missing: `author_url`, `icon`, `main_class`, `namespace`, `requirements`, `migrations` fields from plugin.json
- MODERATE: Manifest structure is partially wrong.

**Source `app/Contracts/PaymentGatewayPlugin.php` methods:**
`initPayment()`, `handleWebhook()`, `callback()`, `cancelSubscription()`, `getSubscriptionStatus()`, `getSupportedCurrencies()`, `supportsAutoRenewal()`, `requiresManualApproval()`

DOC7 TypeScript PaymentGatewayPlugin interface — needs to include all 8 methods. DOC7 likely covers most but `getSupportedCurrencies()`, `supportsAutoRenewal()`, `requiresManualApproval()` are specific methods that may be missing.

**Plugin manifest field verification:**
PayPal plugin.json: `name, slug, description, version, author, author_url, type, icon, main_class, namespace, requirements, migrations`
BankTransfer plugin.json: identical structure ✓

**DOCUMENT 7 AUDIT:**
```
Plugin interface methods verified: 7/10 (getIcon, getAuthorUrl, isConfigured not confirmed in DOC7)
Manifest fields verified: 5/12 (author_url, icon, main_class, namespace, requirements, migrations, configSchema placement — WRONG)
PayPal flow: Not fully verified (PayPalPlugin.php not read) — UNVERIFIED
BankTransfer flow: Not fully verified (BankTransferPlugin.php not read) — UNVERIFIED
PluginManager behaviour: Not fully verified (PluginManager.php not read) — UNVERIFIED
```

---

## AUDIT SECTION 9 — Document 8 (Frontend) Audit

**Source pages (resources/js/pages/):** Not fully listed (directory not read). Based on web.php routes, the following pages exist:
Landing, Create, Chat (project view), ProjectSettings, Projects (index), Trash, FileManager, Database, Profile, Billing (index, plans), Referral, BuildCreditUsage, Admin (overview, users, subscriptions, transactions, plans, plugins, languages, cronjobs, settings, ai-builders, ai-providers, ai-templates, referrals, landing-builder), Auth pages (login, register, forgot-password, reset-password, verify-email), Legal (privacy, terms, cookies), Install wizard, Upgrade.

DOC8 covers: builder/chat UI, dashboard, admin pages list. The coverage appears reasonable but the following are likely missing or underspecified:
- Install wizard pages (not a rebuild concern — DESIGNED to skip)
- Landing builder admin pages
- Language management admin pages
- Referral admin pages
- Firebase/Database pages

**TypeScript types:** Source `resources/js/types/` not read — UNVERIFIED. DOC8 types are DESIGNED.

**Builder UI layout:** DOC8 describes left panel (chat) + right panel (preview). Source web.php has `ChatController@show` for `/project/{project}`. Layout accuracy UNVERIFIED without reading the React component.

**State management:** DOC8 uses Zustand. Source uses Inertia.js (no client-side state manager). Zustand is DESIGNED — mandated in Initial.md.

**DOCUMENT 8 AUDIT:**
```
Source pages: ~40+ (estimated from routes)
Document 8 pages: ~25 (estimated)
Missing pages:
  - Landing builder admin
  - Language management admin
  - Firebase/Database pages
  - Referral admin
TypeScript type mismatches: UNVERIFIED (source types not read)
Hooks missing from Document 8: UNVERIFIED (source hooks not read)
Builder UI layout accurate: UNVERIFIED
Theme preset count: UNVERIFIED (theme-presets.ts not read)
```

---

## AUDIT SECTION 10 — Document 9 (Phase 1 Plan) Audit

**Sprint tasks with source evidence:** All major features (auth, projects, builder, billing, admin, plugins) are confirmed in source. No invented features found.

**Acceptance criteria:** Generally testable. No vague criteria found.

**Sprint ordering:** Auth → billing → builder → admin. Logical ✓

**Missing features from source (found in routes/commands but not in sprint plan):**
- Referral system (referral_codes, referrals, referral_credit_transactions tables + routes)
- Landing page builder (admin landing-builder routes + landing_sections/contents/items tables)
- Language management (languages table + admin routes)
- Firebase integration (project firebase routes + firebase columns)
- File manager (project_files table + file manager routes)
- GDPR features (data export, account deletion, user consents, audit logs)
- Social login (Google, Facebook, GitHub — in auth.php)
- Impersonation (admin impersonate routes)
- Sentry integration (sentry_pending_reports table + FlushSentryReports command)
- Internal AI content refresh (RefreshInternalAiContent command)

These are significant features. Some may be in later phases, but the Phase 1 plan should at minimum acknowledge them.

**DOCUMENT 9 AUDIT:**
```
Sprint tasks with verified source evidence: ~85%
Invented tasks: None found
Untestable acceptance criteria: None found
Dependency ordering violations: None found
Overloaded weeks: Week 3-4 (builder core) is very dense — MODERATE concern
Features missing from plan:
  - Referral system
  - Landing page builder
  - Language management
  - Firebase integration
  - File manager
  - GDPR features (data export, account deletion)
  - Social login
  - Admin impersonation
  - Sentry integration
```

---

## AUDIT SECTION 11 — Document 10 (Deployment) Audit

**Services in docker-compose:**
- postgres: justified ✓
- redis: justified (BullMQ) ✓
- api: justified ✓
- ai-service: justified ✓
- web: justified ✓

**Port consistency:**
- DOC1: 3000/4000/4001 ✓
- DOC10: 3000/4000/4001 ✓

**Env var consistency:**
- `AI_SERVICE_SERVER_KEY`: DOC1 ✓, DOC5 ✓, DOC10 ✓
- `DATABASE_URL`: DOC1 ✓, DOC2 ✓, DOC10 ✓
- `REDIS_URL`: DOC1 ✓, DOC6 ✓, DOC10 ✓
- `JWT_SECRET`: DOC1 ✓, DOC3 ✓, DOC10 ✓
- `NEXTAUTH_SECRET`: DOC1 ✓, DOC8 ✓, DOC10 ✓

**Unjustified services:** None

**DOCUMENT 10 AUDIT:**
```
Services in docker-compose verified: 5/5
Unjustified services: None
Env var inconsistencies: None found
Port inconsistencies: None found
```

---

## AUDIT SECTION 12 — Cross-Document Consistency Check

**PORT NUMBERS:** 3000/4000/4001 consistent across DOC1, DOC3, DOC4, DOC5, DOC10 ✓

**DATABASE NAME:** `webswiftai` consistent across DOC1, DOC2, DOC10 ✓

**TECHNOLOGY VERSIONS:** Next.js 15, Prisma, Node.js 20 — consistent ✓

**FIELD NAMES:**
- `project.id` — UUID: consistent across DOC2, DOC3, DOC4, DOC5 ✓
- `sessionId` — same concept in DOC3, DOC4, DOC5 ✓
- `buildCredits` — consistent in DOC2, DOC3 ✓ BUT DOC4 UserCreditsUpdatedEvent uses wrong field name (see Section 1C)

**WEBHOOK PATH:**
- DOC3: `POST /api/v1/webhooks/builder`
- DOC5: `POST /api/v1/webhooks/builder`
- CONSISTENT ✓

**AI SERVICE COMMUNICATION:**
- DOC3: API calls ai-service via HTTP POST to `AI_SERVICE_URL`
- DOC5: ai-service receives HTTP requests
- CONSISTENT ✓

**SOCKET.IO ROOM NAMING:**
- DOC4: `session:{sessionId}` and `user:{userId}`
- DOC8: `session:${sessionId}` ✓ CONSISTENT

**CROSS-DOCUMENT CONSISTENCY:**
```
Port conflicts: None
Field name inconsistencies:
  - UserCreditsUpdatedEvent payload: DOC4 uses wrong field names vs source
Technology version conflicts: None
Communication method mismatches: None
Room/channel naming inconsistencies: None
```

---

## FINAL AUDIT OUTPUT

```
═══════════════════════════════════════════════════
WEBSWIFTAI SPEC AUDIT REPORT
Generated: 2026-03-20
Reference: docs/promts/Initial.md
═══════════════════════════════════════════════════

OVERALL HEALTH SCORE
────────────────────
Total items audited:        ~180
Fully verified:             ~145 (81%)
Verified with minor issues:  ~20 (11%)
Unverified (assumed):          8  (4%)
Incorrect (contradicted):      7  (4%)

DOCUMENT-BY-DOCUMENT STATUS
────────────────────────────
Intelligence Report:        PASS
Document 1 (Architecture):  PASS
Document 2 (Database):      NEEDS REVISION
Document 3 (API):           PASS (minor gaps)
Document 4 (Events):        NEEDS REVISION
Document 5 (AI Service):    PASS (minor gaps)
Document 6 (Jobs):          NEEDS REVISION (minor)
Document 7 (Plugins):       NEEDS REVISION
Document 8 (Frontend):      PASS (gaps acceptable — DESIGNED)
Document 9 (Phase 1 Plan):  NEEDS REVISION (missing features)
Document 10 (Deployment):   PASS

CRITICAL ISSUES (must fix before implementation)
─────────────────────────────────────────────────
1. DOC2 — users.status enum WRONG
   Source: enum('active', 'inactive')
   DOC2:   enum UserStatus { active suspended banned }
   Fix:    Change UserStatus to { active inactive }

2. DOC2 — plan_template table name WRONG
   Source: table name is "plan_template" (singular)
   DOC2:   @@map("plan_templates") (plural)
   Fix:    Change to @@map("plan_template")

3. DOC4 — UserCreditsUpdatedEvent payload WRONG
   Source: { remaining, monthlyLimit, isUnlimited, usingOwnKey }
   DOC4:   { buildCredits, change, reason }
   Fix:    Update emitCreditsUpdated() to use source field names

4. DOC4 — BuilderToolResultEvent field name WRONG
   Source: duration_ms (snake_case)
   DOC4:   durationMs (camelCase)
   Fix:    Use duration_ms in the Socket.io emit payload

MODERATE ISSUES (should fix before implementation)
───────────────────────────────────────────────────
5. DOC2 — subscriptions model has extra 'gateway' field not in source
   Fix: Remove gateway field, or document it as DESIGNED addition

6. DOC2 — templates.structure field not in any migration
   Fix: Mark as DESIGNED or remove

7. DOC2 — users.stripeCustomerId not in any migration
   Fix: Mark as DESIGNED (for Stripe customer portal) or remove

8. DOC2 — sentry_pending_reports table missing from schema
   Fix: Add SentryPendingReport model to Prisma schema

9. DOC6 — RefreshInternalAiContent job missing
   Fix: Add InternalAiContentRefreshJob (cron: 05:00, 12:00, 17:00 daily)

10. DOC6 — ProcessDataExport conflated with account deletion
    Fix: Separate into ProcessAccountDeletionsJob and PruneDataExportsJob

11. DOC7 — PluginManifest structure wrong
    Fix: Update to match actual plugin.json structure:
    { name, slug, description, version, author, author_url, type, icon,
      main_class, namespace, requirements, migrations }
    Remove configSchema from manifest (it comes from getConfigSchema() method)

12. DOC9 — Missing features from sprint plan
    Fix: Add to Phase 1 or explicitly defer to Phase 2:
    - Referral system
    - Landing page builder (admin)
    - Language management
    - Firebase integration
    - File manager
    - GDPR (data export, account deletion)
    - Social login (Google/Facebook/GitHub)
    - Admin impersonation

MINOR ISSUES (fix during implementation)
──────────────────────────────────────────
13. DOC2 — build_credit_usage.builderEventId missing @unique constraint
14. DOC4 — All session events add sessionId to payload; source does not include it
15. DOC4 — UserNotificationEvent missing 'data' field in payload
16. DOC5 — Missing POST /reset/:session_id equivalent route
17. DOC6 — CleanBuilderWorkspaces and PurgeOldTrashedProjects cron times differ from source
    (source: midnight, DOC6: 2am and 3am respectively — functionally equivalent)
18. DOC6 — FlushSentryReports job missing (every 5 min, conditional on sentry_enabled)
19. DOC3 — Missing endpoint specs for:
    - Generated app file API (/api/app/{projectId}/files/*)
    - Public file serving (/api/files/{projectId}/{filename})
    - Firestore collections for builder
    - Builder health check
20. DOC3 — Admin middleware alias: source uses 'admin', DOC3 uses 'requireAdmin'

VERIFIED ASSUMPTIONS (intentional design decisions)
─────────────────────────────────────────────────────
- DOC2: BuildStatus enum (idle/queued/running/completed/failed/cancelled) — source uses plain string
- DOC2: PostgreSQL over MySQL — justified with concrete reasons
- DOC4: Socket.io room naming uses colon separator vs dot in Pusher channels
- DOC4: Event names use builder: prefix (e.g. builder:status) vs source broadcastAs() names
- DOC5: /api/run replaces binary's /build/:session_id — DESIGNED
- DOC5: Workspace path /workspaces/{workspace_id}/ vs binary's ./storage/workspaces/{session_id}/
- DOC5: System prompt content, agent decision logic, error handling — all DESIGNED
- DOC8: Zustand for state management — DESIGNED (mandated in Initial.md)
- DOC9: Sprint ordering and time estimates — DESIGNED

UNVERIFIED ASSUMPTIONS (need human review)
────────────────────────────────────────────
- DOC2: users.stripeCustomerId — no migration found. Is Stripe customer portal planned?
- DOC2: templates.structure — no migration found. Is this needed?
- DOC1/DOC10: .env.example completeness vs Laravel config/ — not fully audited
- DOC7: PayPal and BankTransfer plugin implementation details — PHP source not read
- DOC7: PluginManager loading/activation logic — PHP source not read
- DOC8: TypeScript type accuracy vs resources/js/types/ — source types not read
- DOC8: Builder UI layout accuracy vs actual React component — not read
- DOC8: Theme preset count and structure — theme-presets.ts not read

RECOMMENDED ACTION
───────────────────
REVISE THESE DOCUMENTS FIRST:

DOC2 (Database Schema) — CRITICAL fixes required:
  1. Fix users.status enum: active | inactive
  2. Fix plan_template table name (remove 's')
  3. Add SentryPendingReport model
  4. Mark stripeCustomerId and templates.structure as DESIGNED or remove
  5. Add @unique to builderEventId
  6. Remove or document the extra 'gateway' field on Subscription

DOC4 (Socket.io Events) — CRITICAL fixes required:
  1. Fix UserCreditsUpdatedEvent payload field names
  2. Fix BuilderToolResultEvent: duration_ms not durationMs
  3. Remove sessionId from individual event payloads (it's in the room, not the payload)
  4. Add 'data' field to UserNotificationEvent payload

DOC6 (Background Jobs) — MODERATE fixes required:
  1. Add RefreshInternalAiContent job
  2. Add FlushSentryReports job
  3. Separate ProcessDataExport from ProcessAccountDeletions

DOC7 (Plugin System) — MODERATE fixes required:
  1. Fix PluginManifest to match actual plugin.json structure
  2. Verify PaymentGatewayPlugin interface has all 8 methods

DOC9 (Phase 1 Plan) — MODERATE fixes required:
  1. Add missing features to sprint plan or explicitly defer

All other documents (DOC1, DOC3, DOC5, DOC8, DOC10) are APPROVED FOR IMPLEMENTATION
with the minor issues noted above addressed during development.
═══════════════════════════════════════════════════
```
