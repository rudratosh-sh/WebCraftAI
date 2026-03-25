# DOCUMENT 3 — COMPLETE API SPECIFICATION

## 3.1 API Design Principles

- All endpoints prefixed with `/api/v1/`
- JWT Bearer token in `Authorization: Bearer <token>` header
- Error format: `{ "error": { "code": "string", "message": "string", "details"?: any } }`
- Success format: `{ "data": T, "meta"?: { "page": n, "perPage": n, "total": n } }`
- All timestamps ISO 8601. All project IDs are UUIDs (strings). User/plan IDs are integers.
- HTTP 422 for validation errors, 429 for rate limit, 401 for bad token, 403 for forbidden

## 3.2 Endpoint Registry

### Group 1 — Authentication

**POST /api/v1/auth/register** — public, 5/min per IP
Request: `{ name, email, password, referralCode? }`
Response 201: `{ data: { user: UserDto, token, refreshToken } }`
Errors: `auth/email_taken`, `auth/registration_disabled`, `auth/weak_password`
Side effects: sends verification email; tracks referral; assigns free plan

**POST /api/v1/auth/login** — public, 10/min per IP
Request: `{ email, password }`
Response: `{ data: { user: UserDto, token, refreshToken } }`
Errors: `auth/invalid_credentials`, `auth/account_suspended`, `auth/account_banned`

**POST /api/v1/auth/logout** — jwt
Invalidates the refresh token. Response: `{ data: { success: true } }`

**POST /api/v1/auth/refresh** — public
Request: `{ refreshToken }`
Response: `{ data: { token, refreshToken } }`
Errors: `auth/invalid_refresh_token`, `auth/refresh_token_expired`

**POST /api/v1/auth/forgot-password** — public, 3/min per IP
Request: `{ email }`
Response: `{ data: { success: true } }` (always 200, never reveals if email exists)
Side effects: sends password reset email with signed token (expires 1 hour)

**POST /api/v1/auth/reset-password** — public
Request: `{ token, email, password, passwordConfirmation }`
Response: `{ data: { success: true } }`
Errors: `auth/invalid_reset_token`, `auth/reset_token_expired`

**POST /api/v1/auth/verify-email** — public
Request: `{ token, email }`
Response: `{ data: { user: UserDto, token, refreshToken } }`
Errors: `auth/invalid_verification_token`

**POST /api/v1/auth/resend-verification** — jwt, 2/min per user
Response: `{ data: { success: true } }`
Errors: `auth/already_verified`

**GET /api/v1/auth/me** — jwt
Response: `{ data: { user: UserDto & { plan: PlanDto, subscription: SubscriptionDto | null, buildCredits: number } } }`

### Group 2 — User Profile

**GET /api/v1/profile** — jwt
Response: `{ data: { user: UserDto, aiSettings: AiSettingsDto, consents: ConsentDto[] } }`

**PUT /api/v1/profile** — jwt
Request: `{ name?, locale? }`
Response: `{ data: { user: UserDto } }`

**PUT /api/v1/profile/password** — jwt
Request: `{ currentPassword, newPassword }`
Errors: `auth/wrong_password`, `auth/weak_password`

**POST /api/v1/profile/avatar** — jwt, multipart/form-data
Request: `file` (image, max 2MB)
Response: `{ data: { avatarUrl: string } }`
Side effects: uploads to R2, deletes old avatar

**DELETE /api/v1/profile/avatar** — jwt
Removes avatar, resets to null.

**GET /api/v1/profile/ai-settings** — jwt
Response: `{ data: { preferredProvider, preferredModel, hasOpenaiKey, hasAnthropicKey, hasGrokKey, hasDeepseekKey, hasZhipuKey, soundsEnabled, soundStyle, soundVolume } }`
Note: never returns actual key values, only boolean `has*` flags

**PUT /api/v1/profile/ai-settings** — jwt
Request: `{ preferredProvider?, preferredModel?, openaiApiKey?, anthropicApiKey?, grokApiKey?, deepseekApiKey?, zhipuApiKey?, soundsEnabled?, soundStyle?, soundVolume? }`
Business logic: validates API key format before saving; encrypts with AES-256-GCM

**GET /api/v1/profile/notifications** — jwt
Query: `?page=1&perPage=20&unreadOnly=false`
Response: `{ data: NotificationDto[], meta: { unreadCount, page, perPage, total } }`

**POST /api/v1/profile/notifications/read** — jwt
Request: `{ ids?: string[] }` — omit ids to mark all read
Response: `{ data: { updated: number } }`

**DELETE /api/v1/profile/notifications/:id** — jwt

**POST /api/v1/profile/export-data** — jwt, 1/day per user
Creates DataExportRequest. Side effects: queues processDataExport job.
Response: `{ data: { requestId, estimatedReadyAt } }`

**POST /api/v1/profile/request-deletion** — jwt
Request: `{ password }` — requires password confirmation
Creates AccountDeletionRequest with scheduledDeletionAt = now + 7 days.
Side effects: sends account-deletion-scheduled email with cancellation link.

**POST /api/v1/profile/cancel-deletion** — public (uses cancellation token)
Request: `{ token }`
Cancels the deletion request.

**GET /api/v1/profile/consents** — jwt
Response: `{ data: ConsentDto[] }`

**PUT /api/v1/profile/consents** — jwt
Request: `{ consents: { type: string, consented: boolean }[] }`

### Group 3 — Projects

**GET /api/v1/projects** — jwt
Query: `?page=1&perPage=20&status=all|active|trashed&starred=false&search=`
Response: `{ data: ProjectDto[], meta: { page, perPage, total } }`
Business logic: only returns projects owned by authenticated user; filters deleted_at IS NULL unless status=trashed

**POST /api/v1/projects** — jwt
Request: `{ name, description?, templateId?, themePreset?, initialPrompt? }`
Response 201: `{ data: ProjectDto }`
Errors: `project/plan_limit_reached`, `credits/insufficient`
Business logic:
  1. Check user's plan maxProjects limit
  2. Generate UUID, api_token
  3. If templateId provided, validate it's accessible on user's plan
  4. Create project with buildStatus=idle

**GET /api/v1/projects/:id** — jwt
Response: `{ data: ProjectDto & { conversationHistory: Message[], files: ProjectFileDto[] } }`
Errors: `project/not_found`, `project/unauthorized`
Side effects: updates lastViewedAt

**PUT /api/v1/projects/:id** — jwt
Request: `{ name?, description?, themePreset?, customInstructions?, isStarred?, publishedTitle?, publishedDescription?, publishedVisibility? }`
Response: `{ data: ProjectDto }`

**DELETE /api/v1/projects/:id** — jwt
Soft deletes (sets deletedAt). Response: `{ data: { success: true } }`
Errors: `project/build_in_progress` — cannot delete while building

**POST /api/v1/projects/:id/restore** — jwt
Clears deletedAt. Errors: `project/not_found` (must query trashed projects)

**POST /api/v1/projects/:id/thumbnail** — jwt, multipart/form-data
Uploads screenshot as project thumbnail to R2.

### Group 4 — Builder / Chat (Most Important)

**GET /api/v1/projects/:id/chat/history** — jwt
Response: `{ data: { history: Message[], compactedHistory: Message[] | null, estimatedTokens: number } }`

**POST /api/v1/projects/:id/chat/message** — jwt, 10 builds/hour per user
```typescript
// Request
{
  message: string,          // user's prompt
  attachments?: string[],   // R2 file URLs already uploaded
}
// Response 202 — build starts async, events come via Socket.io
{
  data: {
    sessionId: string,      // join Socket.io room `session:${sessionId}`
    buildStatus: 'queued'
  }
}
```
Errors: `project/build_in_progress`, `credits/insufficient`, `credits/plan_limit_reached`, `builder/no_builder_available`
Business logic:
  1. Check no active build on this project (buildStatus != 'running'/'queued')
  2. Check user has build credits (or own API key)
  3. Run repeated-prompt detection (Jaccard similarity, threshold 0.5, last 5 messages) — if triggered, append NOTE to prompt
  4. Select builder from plan.builderId (or any active builder as fallback)
  5. Get AI config: if user.isUsingOwnApiKey → use their key; else use plan's aiProvider
  6. Look up creditsPerBuild for the selected model from aiProvider.modelPricing (e.g. { "gpt-4o": 5, "claude-3-5-sonnet": 3 }). Default to 1 if model not found in pricing map.
  6b. If user.buildCredits < creditsPerBuild and not usingOwnKey → return credits/insufficient with { required: creditsPerBuild, remaining: user.buildCredits }
  7. Inject remaining_build_credits into aiConfig.agent
  7. Inject remaining_build_credits into aiConfig.agent
  8. Build project_capabilities payload (firebase enabled?, storage limits)
  9. Build theme_preset payload if project.themePreset set
  10. POST to AI service /api/run with full payload
  11. Update project: buildSessionId, buildStatus=running, buildStartedAt
  12. Append user message to conversationHistory
  13. Return 202 with sessionId

**DELETE /api/v1/projects/:id/chat/history** — jwt
Clears conversationHistory and compactedHistory. Errors: `project/build_in_progress`

**GET /api/v1/projects/:id/build/status** — jwt
Response: `{ data: { buildStatus, buildSessionId, buildStartedAt, buildCompletedAt } }`

**POST /api/v1/projects/:id/build/stop** — jwt
Calls AI service POST /api/stop/:sessionId. Updates buildStatus=cancelled.

**GET /api/v1/projects/:id/build-credits** — jwt
Response: `{ data: { remaining: number, total: number, resetAt: string, usingOwnKey: boolean, selectedModelCost: number } }`

**GET /api/v1/projects/:id/workspace/files** — jwt
Proxies to AI service GET /api/files-workspace/:sessionId
Response: `{ data: { files: WorkspaceFile[] } }`

**GET /api/v1/projects/:id/workspace/file** — jwt
Query: `?path=src/App.tsx`
Proxies to AI service GET /api/file-workspace/:sessionId?path=...

**GET /api/preview/[projectId]** — Next.js API route (not Express), jwt session cookie
Fetches the project's latest build output from R2 storage and serves it as HTML. Injects __APP_CONFIG__ script tag into index.html before returning. This route is on port 3000 (Next.js), NOT port 4000 (Express).
Response: HTML (Content-Type: text/html)
Errors: 404 if project has no published build, 401 if project is private and user is not owner
Note: This is the src URL for the PreviewFrame iframe in the builder chat page.

**PUT /api/v1/projects/:id/workspace/file** — jwt
Request: `{ path: string, content: string }`
Proxies to AI service PUT /api/file-workspace/:sessionId

**GET /api/v1/projects/:id/suggestions** — jwt
Proxies to AI service GET /api/suggestions/:sessionId
Response: `{ data: { suggestions: string[] } }`

### Group 5 — Publishing

**POST /api/v1/projects/:id/publish** — jwt
Business logic:
  1. Validate project has been built (buildStatus=completed)
  2. If no subdomain set, auto-generate from project name (slugified, unique)
  3. Check plan enableSubdomains
  4. Trigger build if workspace exists (POST /api/build-workspace/:id to AI service)
  5. Download ZIP from AI service, extract to R2 or local storage
  6. Inject __APP_CONFIG__ into index.html
  7. Set publishedAt, publishedVisibility
Response: `{ data: { publishedUrl: string, subdomain: string } }`
Errors: `project/not_built`, `billing/subdomain_not_allowed`

**POST /api/v1/projects/:id/unpublish** — jwt
Clears publishedAt, subdomain. Response: `{ data: { success: true } }`

**GET /api/v1/projects/:id/publish/status** — jwt
Response: `{ data: { isPublished, publishedUrl, subdomain, publishedAt } }`

**PUT /api/v1/projects/:id/subdomain** — jwt
Request: `{ subdomain: string }` — 3-63 chars, alphanumeric + hyphens
Errors: `domain/subdomain_taken`, `billing/subdomain_not_allowed`

### Group 6 — Custom Domains

**GET /api/v1/projects/:id/domain** — jwt
Response: `{ data: { domain, verificationStatus, sslStatus, sslExpiresAt, dnsInstructions } }`

**POST /api/v1/projects/:id/domain** — jwt
Request: `{ domain: string }`
Errors: `domain/already_taken`, `billing/custom_domain_not_allowed`, `billing/domain_limit_reached`
Business logic: validates domain format; checks uniqueness; creates record with verificationStatus=pending; returns DNS instructions (A record pointing to server IP)

**DELETE /api/v1/projects/:id/domain** — jwt
Removes custom domain record.

**POST /api/v1/projects/:id/domain/verify** — jwt
Triggers immediate DNS check (normally done by cron). Updates verificationStatus.
Response: `{ data: { verified: boolean, message: string } }`

### Group 7 — File Manager

**GET /api/v1/projects/:id/files** — jwt
Response: `{ data: ProjectFileDto[], meta: { storageUsedBytes, storageMaxBytes } }`

**POST /api/v1/projects/:id/files/upload** — jwt, multipart/form-data
Request: `file` field
Errors: `files/storage_limit_exceeded`, `files/file_too_large`, `files/type_not_allowed`
Business logic: validates against plan limits; uploads to R2; updates storageUsedBytes

**POST /api/v1/projects/:id/files/upload-url** — jwt
Request: `{ filename: string, mimeType: string, size: number }`
Response: `{ data: { uploadUrl: string, fileId: string } }` — presigned R2 URL for direct upload

**DELETE /api/v1/projects/:id/files/:fileId** — jwt
Deletes from R2 and DB; decrements storageUsedBytes.

### Group 8 — Templates

**GET /api/v1/templates** — jwt
Response: `{ data: TemplateDto[] }` — filtered to templates accessible on user's plan

**GET /api/v1/templates/:id** — jwt

**GET /api/v1/templates/:id/download** — server-key auth (AI service only)
Returns template ZIP for workspace initialization.

### Group 9 — Billing

**GET /api/v1/billing/plans** — public
Response: `{ data: PlanDto[] }` — only active plans, sorted by sortOrder

**GET /api/v1/billing/subscription** — jwt
Response: `{ data: SubscriptionDto | null }`

**POST /api/v1/billing/subscribe/:planId** — jwt
Request: `{ gateway: 'stripe' | 'paypal' | 'bank_transfer' | 'referral_credits', billingPeriod?: 'monthly' | 'yearly' }`
Response varies by gateway:
- stripe: `{ data: { checkoutUrl: string } }` — redirect to Stripe Checkout
- paypal: `{ data: { orderId: string, approvalUrl: string } }`
- bank_transfer: `{ data: { transactionId, bankDetails, instructions } }`
- referral_credits: `{ data: { success: true, subscription: SubscriptionDto } }` — immediate activation if balance sufficient

**POST /api/v1/billing/portal** — jwt (Stripe only)
Response: `{ data: { portalUrl: string } }` — Stripe Customer Portal URL

**GET /api/v1/billing/transactions** — jwt
Query: `?page=1&perPage=20`
Response: `{ data: TransactionDto[], meta }`

**GET /api/v1/billing/invoice/:transactionId** — jwt
Response: PDF file stream with Content-Type: application/pdf

**POST /api/v1/billing/paypal/capture-order** — jwt
Request: `{ orderId: string }`
Captures PayPal order and activates subscription.

**POST /api/v1/billing/bank-transfer/confirm/:transactionId** — jwt+admin
Admin approves a pending bank transfer. Activates subscription.

### Group 10 — Referrals

**GET /api/v1/referral/code** — jwt
Response: `{ data: { code, slug, shareUrl, stats: { clicks, signups, conversions, earnings } } }`

**POST /api/v1/referral/code/generate** — jwt
Creates referral code if user doesn't have one. Response: `{ data: ReferralCodeDto }`

**GET /api/v1/referral/stats** — jwt
Response: `{ data: { totalEarnings, balance, referrals: ReferralDto[], transactions: ReferralCreditTransactionDto[] } }`

**GET /api/v1/referral/track/:code** — public
Tracks a referral click (sets cookie). Redirects to registration page.

### Group 11 — Landing Page (Public)

**GET /api/v1/landing** — public
Response: `{ data: { sections: LandingSectionDto[], content: Record<string, string> } }`

### Group 12 — Webhooks

**POST /api/v1/webhooks/stripe** — Stripe-signature verified
Handles: `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`

**POST /api/v1/webhooks/paypal** — PayPal-signature verified
Handles: `PAYMENT.CAPTURE.COMPLETED`, `BILLING.SUBSCRIPTION.CANCELLED`

**POST /api/v1/webhooks/builder** — X-Server-Key auth (AI service → API)
```typescript
// Body from AI service
{
  session_id: string,
  event_type: 'status' | 'thinking' | 'action' | 'tool_call' | 'tool_result' |
              'message' | 'error' | 'complete' | 'summarization_complete',
  data: object,
  timestamp: string
}
```
Business logic per event_type:
- `message`: persist assistant message to conversationHistory (with row lock to prevent race with `complete`)
- `complete`: persist final message; deduct build credits; emit Socket.io events; send user notification; update buildStatus
- `summarization_complete`: store compactedHistory from data.compacted_history
- `error`: update buildStatus=failed; emit Socket.io error event
- all others: emit corresponding Socket.io event to `session:${sessionId}` room

### Groups 13–22 — Admin Endpoints

All require `jwt + role=admin`. Rate limit: 300/min per admin user.

**GET /api/v1/admin/stats/overview** — admin
Response: `{ data: { totalUsers, activeSubscriptions, mrr, buildsToday, creditsUsedToday, newUsersThisWeek, dailyRevenue: { date: string, amount: number }[], dailyBuilds: { date: string, count: number }[] } }`

**GET /api/v1/admin/users** — admin
Query: `?page&perPage&search&role&status&planId`
Response: `{ data: AdminUserDto[], meta }`

**POST /api/v1/admin/users** — admin
Creates user directly (bypasses email verification).

**PUT /api/v1/admin/users/:id** — admin
Can update: name, email, role, status, planId, buildCredits

**POST /api/v1/admin/users/:id/suspend** — admin
Sets status=suspended. Side effects: invalidates all user sessions.

**POST /api/v1/admin/users/:id/impersonate** — admin
Response: `{ data: { token, refreshToken } }` — JWT scoped to that user. Audit logged.

**POST /api/v1/admin/impersonate/exit** — jwt (impersonation token)
Ends the impersonation session. Returns the original admin's token pair.
Response: `{ data: { token, refreshToken } }` — JWT for the original admin user.

**POST /api/v1/admin/users/:id/build-credits/adjust** — admin
Request: `{ amount: number, reason: string }` — positive or negative delta

**GET/POST/PUT/DELETE /api/v1/admin/plans** — admin
Full CRUD. PUT /api/v1/admin/plans/reorder accepts `{ ids: number[] }` for drag-to-reorder.

**GET/POST/PUT/DELETE /api/v1/admin/ai-providers** — admin
POST /api/v1/admin/ai-providers/:id/test — tests API key connectivity, returns `{ success, message, latencyMs }`

**GET/POST/PUT/DELETE /api/v1/admin/builders** — admin
Registers AI service instances. serverKey is generated server-side, never sent by client.

**GET/PUT /api/v1/admin/subscriptions** — admin
PUT can extend renewalAt, change status, add admin notes.

**POST /api/v1/admin/transactions/:id/approve** — admin
Approves bank transfer. Activates subscription. Sends confirmation email.

**POST /api/v1/admin/transactions/:id/reject** — admin
Request: `{ reason: string }`. Sends rejection email.

**GET /api/v1/admin/plugins** — admin
Response: `{ data: PluginDto[] }` — all registered plugins with config schema

**POST /api/v1/admin/plugins/:slug/activate** — admin
**POST /api/v1/admin/plugins/:slug/deactivate** — admin
**PUT /api/v1/admin/plugins/:slug/config** — admin
Request: `{ config: Record<string, string> }` — encrypted before storage

**GET/PUT /api/v1/admin/settings** — admin
GET returns all settings grouped. PUT accepts partial updates per group:
`PUT /api/v1/admin/settings/general`, `/email`, `/ai`, `/billing`, `/auth`, `/domains`, `/gdpr`, `/referral`, `/integrations`

**GET /api/v1/admin/cronjobs** — admin
Response: `{ data: { name, lastRun, nextRun, lastStatus, lastDuration }[] }`

**GET /api/v1/admin/cronjobs/:name/logs** — admin
Query: `?page&perPage`

**GET/POST/PUT/DELETE /api/v1/admin/templates** — admin
**GET/POST/PUT /api/v1/admin/languages** — admin
**GET /api/v1/admin/referrals** — admin
**GET/POST/PUT/DELETE /api/v1/admin/landing/sections** — admin

### Group 23 — System Status

**GET /api/v1/system/status** — public
Response: `{ data: { maintenance: boolean, message: string | null } }`
Returns current maintenance mode status. When maintenance=true, the Next.js middleware redirects all non-admin users to /maintenance.

### Group 24 — Install Wizard
Response: `{ data: { installed: boolean, step: number } }`
Returns 403 if already installed (INSTALLER_ENABLED=false).

**POST /api/v1/install/database** — public (only during install)
Request: `{ databaseUrl: string }`
Tests DB connection, runs migrations.

**POST /api/v1/install/admin** — public (only during install)
Request: `{ name, email, password, appName, appUrl }`
Creates admin user and seeds system settings.

**POST /api/v1/install/complete** — public (only during install)
Marks installation complete (sets INSTALLER_ENABLED=false in env/DB).

### Group 25 — Internal (AI Service ↔ API)

**GET /api/v1/internal/templates** — X-Server-Key auth
Returns all active templates for AI service workspace initialization.

**GET /api/v1/internal/templates/:id/download** — X-Server-Key auth
Streams template ZIP file.

**GET /api/v1/internal/projects/:id/firebase-collections** — X-Server-Key auth
Returns Firestore collection list for the project (used by AI agent's fetchTemplates tool).

**POST /api/v1/internal/files/:projectId** — project API token auth
File upload from generated app (runtime file uploads). Enforces plan storage limits.

## 3.3 Error Code Registry

```typescript
// Auth
'auth/email_taken'
'auth/registration_disabled'
'auth/weak_password'
'auth/invalid_credentials'
'auth/account_suspended'
'auth/account_banned'
'auth/email_not_verified'
'auth/invalid_reset_token'
'auth/reset_token_expired'
'auth/invalid_verification_token'
'auth/already_verified'
'auth/invalid_refresh_token'
'auth/wrong_password'

// Projects
'project/not_found'
'project/unauthorized'
'project/build_in_progress'
'project/not_built'
'project/plan_limit_reached'

// Credits
'credits/insufficient'
'credits/plan_limit_reached'

// Builder
'builder/no_builder_available'
'builder/session_not_found'
'builder/start_failed'

// Billing
'billing/subscription_required'
'billing/payment_failed'
'billing/subdomain_not_allowed'
'billing/custom_domain_not_allowed'
'billing/domain_limit_reached'
'billing/firebase_not_allowed'
'billing/storage_not_allowed'
'billing/insufficient_referral_credits'

// Domains
'domain/subdomain_taken'
'domain/already_taken'
'domain/verification_failed'
'domain/invalid_format'

// Files
'files/storage_limit_exceeded'
'files/file_too_large'
'files/type_not_allowed'

// General
'validation/invalid_input'
'rate_limit/exceeded'
'server/internal_error'
```

## 3.4 TypeScript DTOs

```typescript
// apps/api/src/types/dto.ts

interface UserDto {
  id: number;
  name: string;
  email: string;
  emailVerifiedAt: string | null;
  avatar: string | null;
  role: 'admin' | 'user';
  status: 'active' | 'suspended' | 'banned';
  locale: string;
  buildCredits: number;
  referralCreditBalance: number;
  createdAt: string;
}

interface ProjectDto {
  id: string; // UUID
  name: string;
  description: string | null;
  thumbnail: string | null;
  buildStatus: 'idle' | 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  buildSessionId: string | null;
  buildStartedAt: string | null;
  buildCompletedAt: string | null;
  isPublic: boolean;
  isStarred: boolean;
  subdomain: string | null;
  publishedAt: string | null;
  customDomain: string | null;
  themePreset: string | null;
  estimatedTokens: number;
  createdAt: string;
  updatedAt: string;
}

interface PlanDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  billingPeriod: 'monthly' | 'yearly' | 'lifetime';
  features: string[];
  isPopular: boolean;
  monthlyBuildCredits: number; // -1 = unlimited
  maxProjects: number | null;
  enableSubdomains: boolean;
  enableCustomDomains: boolean;
  enableFirebase: boolean;
  enableFileStorage: boolean;
  allowUserAiApiKey: boolean;
}

interface SubscriptionDto {
  id: number;
  planId: number;
  plan: PlanDto;
  status: 'pending' | 'active' | 'expired' | 'cancelled';
  amount: number;
  gateway: string;
  startsAt: string | null;
  renewalAt: string | null;
  endsAt: string | null;
  cancelledAt: string | null;
}

interface Message {
  role: 'user' | 'assistant' | 'action';
  content: string;
  category?: string;
  timestamp: string;
  thinkingDuration?: number; // seconds
}
```
