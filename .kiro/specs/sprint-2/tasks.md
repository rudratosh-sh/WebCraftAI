# Sprint 2 Tasks — Auth Completion + Admin Core

## Code Integrity Rule

**Never re-implement Sprint 1 work.** The following are complete and locked:
- `POST /api/v1/auth/register`, `login`, `logout`, `refresh`, `GET /api/v1/auth/me`
- `auth.middleware.ts`, NextAuth credentials provider, login/register pages
- Dashboard shell (Sidebar, Topbar, dashboard/layout.tsx)
- `apps/web/app/globals.css` — all CSS custom properties
- `apps/api/prisma/schema.prisma` — all 29 models (changes via migrations only)

**Exception:** The `register` handler IS modified in Sprint 2 (T-03.7) to send a verification email after user creation. This is the only Sprint 1 file touched for functional reasons.

**Sprint 1 Regression Impact:** After T-03.7, the registration flow changes:
- Before Sprint 2: register → 201 → auto-login → redirect to `/dashboard`
- After Sprint 2 (if `email_verification_required=true` in system settings): register → 201 → verification email sent → user must verify email before accessing dashboard
- Sprint 1 regression test for registration should be updated to account for this change: successful registration no longer guarantees immediate dashboard access if email verification is required.

**Out of scope for Sprint 2:**
- Billing, plans, subscriptions (Sprint 3)
- Builder, chat, projects CRUD (Sprint 4)
- Publishing, custom domains (Sprint 5)
- Referrals, notifications, GDPR, multi-language, landing page public render (Sprint 6)

---

## Tasks

- [x] T-01 Email Service Infrastructure
  - [x] T-01.1 Create `packages/email-templates/package.json` with `@react-email/components` dependency
  - [x] T-01.2 Create `packages/email-templates/src/welcome.tsx` — welcome email template (React Email)
  - [x] T-01.3 Create `apps/api/src/lib/mailer.ts` — Resend primary, Nodemailer SMTP fallback; log active transport on startup
  - [x] T-01.4 Create `apps/api/src/services/email.service.ts` — `sendVerificationEmail`, `sendPasswordResetEmail`, `sendWelcomeEmail`, `sendAdminUserRegistered`

- [x] T-02 Encryption Library
  - [x] T-02.1 Create `apps/api/src/lib/encryption.ts` — AES-256-GCM `encrypt` and `decrypt`; storage format: `base64(iv):base64(authTag):base64(ciphertext)`
  - [x] T-02.2 Export `validateEncryptionKey()` — throws if `ENCRYPTION_KEY` is missing or not exactly 64 hex chars
  - [x] T-02.3 Modify `apps/api/src/index.ts` — call `validateEncryptionKey()` before server starts

- [x] T-03 Email Verification Flow (Module 1.2.1)
  - [x] T-03.1 Create rate-limit middleware file `apps/api/src/middleware/rateLimit.ts`
  - [x] T-03.2 Modify `apps/api/src/routes/auth.routes.ts` — add verify-email, resend-verification, forgot-password, reset-password
  - [x] T-03.3 Add `verifyEmail`, `resendVerification`, `forgotPassword`, `resetPassword` handlers to `apps/api/src/controllers/auth.controller.ts`
  - [x] T-03.4 Implement `forgotPassword` — always return 200 (never reveal if email exists); if user found, send reset email. put all the docs in docs/temp folder for complete sprint 2 devlopment
  - [x] T-03.5 Implement `resetPassword` with Redis single-use invalidation
  - [x] T-03.6 Implement `verifyEmail` with Redis single-use check
  - [x] T-03.7 Modify `register` handler — call `emailService.sendVerificationEmail` after user creation
  - [x] T-03.8 Create `apps/web/app/(auth)/forgot-password/page.tsx`
  - [x] T-03.9 Create `apps/web/app/(auth)/reset-password/page.tsx`
  - [x] T-03.10 Create `apps/web/app/(auth)/verify-email/page.tsx`

- [x] T-04 Google OAuth (Module 1.2.2)
  - [x] T-04.1 Modify `apps/web/lib/auth.ts` — add `GoogleProvider` with `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
  - [x] T-04.2 Modify `apps/api/src/routes/auth.routes.ts` — add `POST /google`
  - [x] T-04.3 Modify `apps/api/src/controllers/auth.controller.ts` — add `googleAuth`: verify Google ID token, upsert user by email (set `emailVerifiedAt` if not set), return JWT pair

- [x] T-05 R2 Storage Client (Module 1.2.3)
  - [x] T-05.1 Create `apps/api/src/lib/storage.ts` — AWS SDK v3 S3Client with R2 endpoint; export `uploadFile(key, buffer, contentType)`, `deleteObject(key)`, `getPresignedUploadUrl(key, contentType, expiresIn)`

- [x] T-06 User Profile API (Module 1.2.3)
  - [x] T-06.1 Create `apps/api/src/routes/profile.routes.ts` — GET/PUT profile, PUT password, POST/DELETE avatar, GET/PUT ai-settings
  - [x] T-06.2 Create `apps/api/src/controllers/profile.controller.ts` — implement all profile handlers
  - [x] T-06.3 `POST /profile/avatar`: multer memory storage (max 2MB), validate MIME type, upload to R2 at `avatars/{userId}/{uuid}.{ext}`, delete old avatar, update `user.avatar`
  - [x] T-06.4 `PUT /profile/ai-settings`: encrypt each API key with `encrypt()` before storing; upsert `UserAiSettings`
  - [x] T-06.5 `GET /profile/ai-settings`: return `has*` boolean flags only — never return raw key values
  - [x] T-06.6 Modify `apps/api/src/index.ts` — mount `profile.routes.ts`

- [x] T-07 User Profile Frontend (Module 1.2.3)
  - [x] T-07.1 Create shadcn components: `apps/web/components/ui/avatar.tsx`, `tabs.tsx`, `textarea.tsx`, `switch.tsx`, `select.tsx`
  - [x] T-07.2 Create `apps/web/app/dashboard/settings/page.tsx` — name, locale, avatar upload/remove; Stitch: `profile_settings/`
  - [x] T-07.3 Create `apps/web/app/dashboard/settings/ai/page.tsx` — provider selector, masked key inputs, sound preferences; Stitch: `ai_settings_updated/` (PRIMARY)

- [x] T-08 Admin Scaffold (Module 1.2.4)
  - [x] T-08.1 Create `apps/api/src/middleware/admin.middleware.ts` — check `req.user.role === 'admin'`; return 403 JSON `{ error: { code: "auth/forbidden", message: "Admin access required" } }`
  - [x] T-08.2 Create `apps/api/src/routes/admin.routes.ts` — mount admin middleware; add `GET /stats/overview`
  - [x] T-08.3 Create `apps/api/src/controllers/admin/stats.controller.ts` — query DB for all overview stats including `dailyRevenue` and `dailyBuilds` (last 30 days)
  - [x] T-08.3b Add `getSystemHealth` to stats controller — checks DB via `prisma.$queryRaw`, Redis via `redis.ping()`, returns `nodeVersion` from `process.version`, `buildId` from `git rev-parse --short HEAD` (falls back to `BUILD_ID` env var)
  - [x] T-08.4 Modify `apps/api/src/index.ts` — mount `admin.routes.ts`
  - [x] T-08.5 Create shadcn components: `apps/web/components/ui/table.tsx`, `badge.tsx`, `skeleton.tsx`, `dropdown-menu.tsx`
  - [x] T-08.6 Create `apps/web/components/admin/DataTable.tsx` — TanStack Table with server-side pagination, debounced search, row hover actions, skeleton loading
  - [x] T-08.7 Create `apps/web/components/admin/StatsCard.tsx` — metric card with icon, value, trend indicator
  - [x] T-08.8 Create `apps/web/components/shared/AdminSidebar.tsx` — all admin nav links
  - [x] T-08.9 Create `apps/web/app/admin/layout.tsx` — server component; redirect non-admin to `/dashboard`; render AdminSidebar + main content
  - [x] T-08.10 Create `apps/web/app/admin/page.tsx` — stats cards + revenue chart + builds chart; Stitch: `admin_overview_with_analytics/` (PRIMARY)
  - [x] T-08.11 Create `apps/web/types/admin.ts` — `AdminUserDto`, `AdminStatsDto` types

- [x] T-09 Admin Users (Module 1.2.5)
  - [x] T-09.1 Create `apps/api/src/services/audit.service.ts` — `createAuditLog(params)` writes to `audit_logs` table
  - [x] T-09.2 Create `apps/api/src/controllers/admin/users.controller.ts` — `listUsers`, `createUser`, `updateUser`, `suspendUser`, `impersonateUser`, `exitImpersonation`, `adjustCredits`
  - [x] T-09.3 `impersonateUser`: sign JWT `{ sub: targetUserId, impersonatedBy: adminId }`; call `auditService.createAuditLog({ event: 'admin.impersonate', userId: adminId, auditableType: 'User', auditableId: targetUserId })`
  - [x] T-09.4 `exitImpersonation`: verify `impersonatedBy` claim; sign new JWT for original admin; return new token pair
  - [x] T-09.5 `suspendUser`: set `status = 'suspended'`; invalidate all user refresh tokens in Redis
  - [x] T-09.6 Modify `apps/api/src/routes/admin.routes.ts` — add user CRUD, suspend, impersonate, exit-impersonation, credits endpoints
  - [x] T-09.7 Create `apps/web/components/admin/UserActionsMenu.tsx` — dropdown: edit, suspend/activate, impersonate, adjust credits
  - [x] T-09.8 Create `apps/web/app/admin/users/page.tsx` — DataTable: name, email, role badge, status badge, plan, credits, created; Stitch: `admin_users/`
  - [x] T-09.9 Create `apps/web/app/admin/users/[id]/page.tsx` — edit form, credit adjustment, subscription history; Stitch: `admin_user_detail/`
  - [x] T-09.10 Modify `apps/web/app/dashboard/layout.tsx` — render ImpersonationBanner when session contains `impersonatedBy`; amber banner with "Exit impersonation" button; Stitch: `admin_landing_editor_impersonation_active/`
  - [x] T-09.11 `listUsers`: add `where.id = { not: req.user!.id }` — logged-in admin excluded from their own user list
  - [x] T-09.12 `updateUser`, `suspendUser`, `deleteUser`: add self-guard — return 403 `admin/cannot_modify_self` if `userId === req.user!.id`
  - [x] T-09.13 `getUser`: add `emailVerifiedAt` and `_count: { select: { projects: true } }` to select — fixes Security Context and System Statistics panels showing stale "Not verified" / "—" values
  - [x] T-09.14 `apps/web/app/admin/users/page.tsx`: read `session?.user?.id`; render "You" badge instead of `UserActionsMenu` for the logged-in admin's own row
  - [x] T-09.15 `apps/web/app/admin/users/page.tsx`: fix pagination — replace `Array.from({ length: Math.min(totalPages, 3) })` with a sliding window that shows pages around the current page with ellipsis

- [x] T-10 System Settings (Module 1.2.6)
  - [x] T-10.1 Create `apps/api/src/controllers/admin/settings.controller.ts` — `getSettings` (all groups), `updateSettingsGroup(group)` (upsert key-value pairs in `system_settings`)
  - [x] T-10.2 Add `GET /api/v1/system/status` public endpoint — returns `{ maintenance: boolean, message: string | null }` from `system_settings`
  - [x] T-10.3 Modify `apps/api/src/routes/admin.routes.ts` — add `GET /settings`, `PUT /settings/:group`
  - [x] T-10.4 Create `apps/web/middleware.ts` — add maintenance mode check: fetch `/api/v1/system/status` (60s cache); if `maintenance=true` and user is not admin, redirect to `/maintenance` (NOTE: This file will be extended in Sprint 5 for subdomain routing — do NOT add subdomain logic now)
  - [x] T-10.5 Create `apps/web/app/maintenance/page.tsx` — full-page maintenance message; Stitch: `maintenance_mode/` (PRIMARY)
  - [x] T-10.6 Create `apps/web/components/admin/SettingsTabs.tsx` — 9-tab form; each tab saves independently; dirty state detection; success toast on save
  - [x] T-10.7 Create `apps/web/app/admin/settings/page.tsx` — renders SettingsTabs with all 9 groups; Stitch: `admin_settings/`

- [x] T-11 Installer Wizard (Module 1.2.7)
  - [x] T-11.1 Create `apps/api/src/routes/install.routes.ts` — `GET /status`, `POST /database`, `POST /admin`, `POST /complete`; all return 403 if `installer_complete` setting is true
  - [x] T-11.2 Create `apps/api/src/controllers/install.controller.ts` — implement all 4 handlers; `POST /complete` sets `system_settings` key `installer_complete = true`
  - [x] T-11.3 Modify `apps/api/src/index.ts` — mount `install.routes.ts`
  - [x] T-11.4 Create `apps/web/app/install/page.tsx` — 4-step wizard; on load call `GET /api/v1/install/status`, redirect to `/login` if 403; Stitch: `installer_welcome_step_1/`, `installer_database_step_2/`, `installer_admin_step_3/`, `installer_complete_step_4/`

- [x] T-12 Admin Landing Editor (Module 1.2.8)
  - [x] T-12.1 Create `apps/api/src/services/landing.service.ts` — `getSections`, `createSection`, `updateSection`, `deleteSection`, `upsertContent`, `createItem`, `updateItem`, `deleteItem`
  - [x] T-12.2 Create `apps/api/src/controllers/admin/landing.controller.ts` — all landing CRUD handlers using `landingService`
  - [x] T-12.3 Modify `apps/api/src/routes/admin.routes.ts` — add `GET/POST/PUT/DELETE /landing/sections` and nested content/items endpoints
  - [x] T-12.4 Create `apps/web/app/admin/landing/page.tsx` — landing page editor; Stitch: `admin_landing_editor_production_grade_builder/` (PRIMARY)
    - Layout: left sidebar (search input + "Layout Sections" header + add_circle button + section list + AI Generator card), col-span-8 content editor + col-span-4 right sidebar (5 collapsible Sprint 5 panels)
    - `SECTION_CONFIG` map drives all field rendering — no `if section.type` chains
    - Per-section Save button with `isSaving` state — NOT save-on-blur
    - Pricing `features` field stored as `string[]` JSON array in `LandingItem.data.features` — NOT comma-separated string
    - Locale hardcoded to `"en"` — locale switcher deferred to Sprint 3
    - Token: `(session as any)?.user?.accessToken`
  - [x] T-12.5 Add Section Modal — wire the + button in the left sidebar; Stitch: `admin_builder_enhanced_add_section_modal/`
    - Modal opens on + button click (full-screen overlay, max-w-5xl, backdrop-blur)
    - Blueprint grid (4 columns): Hero, Features, Pricing, Testimonials, FAQ, Stats — each card shows icon, category label, name, description, variant count
    - Stagger animation (fadeInUp, 0.1s delay per card)
    - AI flux bar (animated gradient, 2px, below modal header)
    - "Select Layout" → POST /api/v1/admin/landing/sections `{ type: selectedType, sortOrder: sections.length }` → close modal → set new section as active → refresh list
    - "Cancel" / close button → close modal without action
    - No schema changes needed — existing `LandingSection.type` is a plain string field

---

## Done When

| Task | Done When |
|------|-----------|
| T-01 | `emailService.sendPasswordResetEmail` sends via Resend when `RESEND_API_KEY` is set; falls back to SMTP when not set |
| T-02 | Server refuses to start if `ENCRYPTION_KEY` is missing or not 64 hex chars; `encrypt(decrypt(x)) === x` for any string |
| T-03 | `POST /forgot-password` always returns 200; `POST /reset-password` with expired token returns `auth/reset_token_expired`; `/verify-email?token=...` sets `emailVerifiedAt` and returns JWT pair |
| T-04 | "Sign in with Google" -> Google consent -> user in DB with `emailVerifiedAt` set -> logged in |
| T-05 | `uploadFile` uploads to R2; `deleteObject` removes it; both work against real R2 bucket |
| T-06 | `POST /profile/avatar` stores file in R2 and returns public URL; `DELETE /profile/avatar` removes from R2 and sets DB to NULL; `PUT /profile/password` rejects wrong current password, accepts correct password; `PUT /profile/ai-settings` stores encrypted key (DB value is not plaintext); `GET /profile/ai-settings` returns `hasOpenaiKey: true` after saving a key |
| T-07 | Profile settings page saves name/locale; avatar upload shows preview; AI settings page shows provider selector and masked key inputs |
| T-08 | `GET /admin/stats/overview` returns real data; non-admin request returns 403 JSON; admin overview page renders stats cards and charts |
| T-09 | `POST /admin/users/:id/impersonate` returns JWT with `impersonatedBy` claim; AuditLog record created in DB; impersonation banner visible in dashboard; "Exit impersonation" returns admin JWT; admin cannot suspend/delete/update their own account (403); admin does not appear in their own user list; pagination shows sliding window around current page |
| T-10 | `PUT /admin/settings/general` persists to `system_settings`; `maintenance_mode=true` redirects non-admin users to `/maintenance`; admin users unaffected |
| T-11 | Fresh install: `GET /install/status` returns `{ installed: false }`; after `POST /install/complete`: returns 403; `/install` redirects to `/login` |
| T-12 | `POST /admin/landing/sections` creates DB record; `GET /admin/landing/sections` returns sections with nested content and items; + button opens Add Section Modal; selecting a blueprint and clicking "Select Layout" creates a new section and activates it in the editor |
## T-01 — Email Service Infrastructure

### T-01.1 Create `packages/email-templates/package.json`

**IMPLEMENT:**
1. Create `packages/email-templates/` directory
2. Create `packages/email-templates/package.json` with `@react-email/components`, `react`, `react-dom` dependencies
3. Add `"name": "@repo/email-templates"` and `"main": "src/index.ts"`

**VERIFY:**
```bash
cat packages/email-templates/package.json | grep "@react-email/components"
# Must return the dependency line
```

**DONE WHEN:**
- [x] `packages/email-templates/package.json` exists with `@react-email/components` dependency

---

### T-01.2 Create `packages/email-templates/src/welcome.tsx`

**IMPLEMENT:**
1. Create React Email component for welcome email
2. Include: greeting with user name, "Get started" CTA button linking to `{APP_URL}/dashboard`
3. Export as default `WelcomeEmail` component

**VERIFY:**
```bash
ls packages/email-templates/src/welcome.tsx
# File must exist
npx tsc --noEmit -p packages/email-templates/tsconfig.json
# Must compile without errors
```

**DONE WHEN:**
- [x] `welcome.tsx` exists and compiles without TypeScript errors
- [x] Component accepts `{ name: string, appUrl: string }` props

---

### T-01.3 Create `apps/api/src/lib/mailer.ts`

**IMPLEMENT:**
1. Check `RESEND_API_KEY` env var — if set, use Resend transport; else use Nodemailer SMTP
2. Log active transport on startup: `"Email transport: Resend"` or `"Email transport: SMTP (host:port)"`
3. Export `sendMail(options: MailOptions): Promise<void>`

**VERIFY:**
```bash
# Start API with RESEND_API_KEY unset, check logs
cd apps/api && pnpm dev 2>&1 | grep "Email transport"
# Must print: "Email transport: SMTP (smtp.mailgun.org:587)" (or configured host)
```

**DONE WHEN:**
- [x] `mailer.ts` compiles without errors
- [x] Startup log shows which transport is active
- [x] `sendMail` function is exported and typed

---

### T-01.4 Create `apps/api/src/services/email.service.ts`

**IMPLEMENT:**
1. `sendVerificationEmail(user, token)` — sends link `{APP_URL}/verify-email?token={token}&email={email}`
2. `sendPasswordResetEmail(user, token)` — sends link `{APP_URL}/reset-password?token={token}&email={email}`
3. `sendWelcomeEmail(user)` — renders `WelcomeEmail` template and sends
4. `sendAdminUserRegistered(user)` — sends notification to `ADMIN_EMAIL` env var

**VERIFY:**
```bash
cd apps/api && pnpm build
# Must compile without TypeScript errors
grep -n "sendVerificationEmail\|sendPasswordResetEmail\|sendWelcomeEmail\|sendAdminUserRegistered" \
  apps/api/src/services/email.service.ts
# Must show all 4 exported functions
```

**DONE WHEN:**
- [x] All 4 methods exported and typed
- [x] `sendAdminUserRegistered` reads `ADMIN_EMAIL` from env
- [x] File compiles without errors

---

## T-02 — Encryption Library

### T-02.1 Create `apps/api/src/lib/encryption.ts`

**IMPLEMENT:**
1. Implement AES-256-GCM `encrypt(plaintext: string): string`
2. Implement `decrypt(stored: string): string`
3. Storage format: `base64(iv):base64(authTag):base64(ciphertext)`
4. Use 96-bit (12-byte) random IV per encryption

**VERIFY:**
```bash
# Quick roundtrip test via node
node -e "
const { encrypt, decrypt } = require('./apps/api/dist/lib/encryption');
const original = 'sk-test-key-12345';
const stored = encrypt(original);
console.log('stored:', stored);
console.log('parts:', stored.split(':').length); // must be 3
console.log('roundtrip:', decrypt(stored) === original); // must be true
"
```

**DONE WHEN:**
- [x] `encrypt(decrypt(x)) === x` for any string
- [x] Stored value has exactly 3 colon-separated base64 parts
- [x] Two calls to `encrypt(x)` produce different stored values (random IV)

---

### T-02.2 Export `validateEncryptionKey()`

**IMPLEMENT:**
1. Export `validateEncryptionKey()` from `encryption.ts`
2. Throws `Error` if `ENCRYPTION_KEY` is missing, not 64 chars, or not valid hex

**VERIFY:**
```bash
# Test with wrong key length
node -e "
process.env.ENCRYPTION_KEY = 'tooshort';
const { validateEncryptionKey } = require('./apps/api/dist/lib/encryption');
try { validateEncryptionKey(); console.log('FAIL — should have thrown'); }
catch(e) { console.log('PASS:', e.message); }
"
# Must print PASS with error message about 64-character hex string
```

**DONE WHEN:**
- [x] Throws with descriptive message when key is missing
- [x] Throws when key is not exactly 64 hex characters
- [x] Does not throw when key is valid 64-char hex string

---

### T-02.3 Modify `apps/api/src/index.ts` — startup validation

**IMPLEMENT:**
1. Import `validateEncryptionKey` from `./lib/encryption`
2. Call `validateEncryptionKey()` before `app.listen()`

**VERIFY:**
```bash
# Unset ENCRYPTION_KEY and try to start server
cd apps/api
ENCRYPTION_KEY="" node dist/index.js 2>&1 | head -5
# Must print error about ENCRYPTION_KEY and exit — server must NOT start

# With valid key, server starts normally
ENCRYPTION_KEY=$(openssl rand -hex 32) node dist/index.js 2>&1 | grep "Server started"
# Must print: Server started on port 4000
```

**DONE WHEN:**
- [x] Server refuses to start if `ENCRYPTION_KEY` is missing or wrong length
- [x] Server starts normally with valid 64-char hex `ENCRYPTION_KEY`

---

## T-03 — Email Verification Flow (Module 1.2.1)

### T-03.1 Create `apps/api/src/middleware/rateLimit.ts`

**IMPLEMENT:**
1. Export `forgotPasswordLimiter` — 3 req/min per IP
2. Export `resendVerificationLimiter` — 2 req/min per user (keyGenerator: `req.user?.id ?? req.ip`)

**VERIFY:**
```bash
cd apps/api && pnpm build
grep -n "forgotPasswordLimiter\|resendVerificationLimiter" apps/api/src/middleware/rateLimit.ts
# Must show both exports
```

**DONE WHEN:**
- [x] Both limiters exported and typed
- [x] File compiles without errors

---

### T-03.2 Modify `apps/api/src/routes/auth.routes.ts`

**IMPLEMENT:**
1. Add `POST /verify-email` — public, no auth
2. Add `POST /resend-verification` — `authMiddleware` then `resendVerificationLimiter` then handler
3. Add `POST /forgot-password` — `forgotPasswordLimiter` then handler
4. Add `POST /reset-password` — public, no auth

**VERIFY:**
```bash
# Check routes are registered
curl -s -X POST http://localhost:4000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"nobody@example.com"}'
# Must return 200 (not 404)

curl -s -X POST http://localhost:4000/api/v1/auth/resend-verification
# Must return 401 (no token) — not 404
```

**DONE WHEN:**
- [x] All 4 routes registered and reachable (no 404)
- [x] `resend-verification` returns 401 without auth token

---

### T-03.3 / T-03.4 / T-03.5 / T-03.6 — Auth Controller Handlers

**IMPLEMENT:**
1. `forgotPassword`: always return `{ data: { success: true } }` 200; if user found, sign JWT `{ sub: userId, email, purpose: 'password_reset' }` (1h); call `emailService.sendPasswordResetEmail`; Redis single-use check is NOT needed here (only on consumption side in resetPassword)
2. `resetPassword`: verify JWT; check `purpose === 'password_reset'`; check Redis `used_token:{SHA256(token)}`; bcrypt.hash new password; update user; `redis.set('used_token:{hash}', '1', 'EX', 3600)`
3. `verifyEmail`: verify JWT; check `purpose === 'email_verification'`; check Redis `used_token:{SHA256(token)}`; set `emailVerifiedAt = now()`; mark token used in Redis; call `emailService.sendWelcomeEmail`; sign JWT pair; return `{ data: { user, token, refreshToken } }`
4. `resendVerification`: check `user.emailVerifiedAt` — if set, return `auth/already_verified` 400; else sign new verification token and call `emailService.sendVerificationEmail`
5. Modify `register` handler: after `prisma.user.create`, call `emailService.sendVerificationEmail(user, token)`

**VERIFY:**
```bash
# Forgot password — always 200
curl -s -X POST http://localhost:4000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"nonexistent@example.com"}'
# Must return: {"data":{"success":true}}

curl -s -X POST http://localhost:4000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local"}'
# Must also return: {"data":{"success":true}} — same response regardless

# Reset password with invalid token
curl -s -X POST http://localhost:4000/api/v1/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"token":"invalidtoken","email":"test@example.com","password":"NewPass123!","passwordConfirmation":"NewPass123!"}'
# Must return 400 with error.code = "auth/invalid_reset_token"

# Resend verification — already verified user
TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')
curl -s -X POST http://localhost:4000/api/v1/auth/resend-verification \
  -H "Authorization: Bearer $TOKEN"
# Must return 400 with error.code = "auth/already_verified"

# Token single-use: after using a reset token once, second use must fail
# (Test manually with a real token from email)
```

**DONE WHEN:**
- [x] `POST /forgot-password` always returns 200 regardless of whether email exists
- [x] `POST /reset-password` with invalid token returns `auth/invalid_reset_token`
- [x] `POST /reset-password` with expired token returns `auth/reset_token_expired`
- [x] `POST /verify-email` sets `emailVerifiedAt` and returns JWT pair
- [x] Using a token a second time returns `auth/invalid_reset_token` (Redis single-use check)
- [x] `POST /resend-verification` returns `auth/already_verified` for verified users
- [x] `POST /register` triggers verification email send

---

### T-03.8 Create `apps/web/app/(auth)/forgot-password/page.tsx`

**IMPLEMENT:**
1. Email input form with submit button
2. On submit: `POST /api/v1/auth/forgot-password`
3. Success state: replace form with "Check your inbox" message
4. Stitch: `forgot_password_page/` (form state), `forgot_password_success/` (success state)

**VERIFY:**
```
Browser: navigate to http://localhost:3000/forgot-password
→ Page renders email input form
→ Submit with any email → success state shows "Check your inbox"
→ No error revealed for non-existent email
```

**DONE WHEN:**
- [x] Page renders without errors
- [x] Form submits and shows success state
- [x] Design matches Stitch `forgot_password_page/` and `forgot_password_success/`

---

### T-03.9 Create `apps/web/app/(auth)/reset-password/page.tsx`

**IMPLEMENT:**
1. Read `?token=...&email=...` from URL on load
2. New password + confirm password form
3. On submit: `POST /api/v1/auth/reset-password`
4. Success state: "Password updated" with link to `/login`
5. Invalid token state: shown when API returns `auth/invalid_reset_token` or `auth/reset_token_expired`
6. Stitch: `reset_password_page/`, `reset_password_invalid_token/`, `reset_password_success/`

**VERIFY:**
```
Browser: navigate to http://localhost:3000/reset-password?token=badtoken&email=test@example.com
→ Form renders
→ Submit → invalid token state shown

Browser: navigate to http://localhost:3000/reset-password (no token)
→ Invalid token state shown immediately
```

**DONE WHEN:**
- [x] Page reads token and email from URL params
- [x] Invalid/expired token shows error state
- [x] Success state shown after password update
- [x] Design matches all 3 Stitch states

---

### T-03.10 Create `apps/web/app/(auth)/verify-email/page.tsx`

**IMPLEMENT:**
1. Read `?token=...&email=...` from URL on load
2. Auto-submit `POST /api/v1/auth/verify-email` on mount (no user action needed)
3. Processing state: spinner shown while request is in flight
4. Success state: "Email verified" — store JWT in NextAuth session, redirect to `/dashboard` after 2s
5. Error state: shown when API returns error
6. Stitch: `verify_email_page/` (processing), `verify_email_success/`, `verify_email_error/`

**VERIFY:**
```
Browser: navigate to http://localhost:3000/verify-email?token=badtoken&email=test@example.com
→ Processing spinner shown briefly
→ Error state shown (invalid token)

# With real token from registration email:
→ Processing → success → redirect to /dashboard
→ DB: SELECT email_verified_at FROM users WHERE email = 'test@example.com';
   Must return a non-null timestamp
```

**DONE WHEN:**
- [x] Token auto-submitted on page load
- [x] Processing/success/error states all render correctly
- [x] On success: NextAuth session updated, redirect to `/dashboard`
- [x] Design matches all 3 Stitch states

---

## T-04 — Google OAuth (Module 1.2.2)

### T-04.1 Modify `apps/web/lib/auth.ts`

**IMPLEMENT:**
1. Import `GoogleProvider` from `next-auth/providers/google`
2. Add to `providers` array: `GoogleProvider({ clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! })`
3. In `jwt` callback (NOT signIn callback): if `account?.provider === 'google' && account.id_token`, call `POST /api/v1/auth/google` with `{ idToken: account.id_token }`; store returned JWT in `token.accessToken` and `token.refreshToken`

**VERIFY:**
```bash
cd apps/web && pnpm build
# Must compile without errors
grep -n "GoogleProvider" apps/web/lib/auth.ts
# Must show GoogleProvider import and usage
```

**DONE WHEN:**
- [x] `GoogleProvider` added to NextAuth config
- [x] `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` referenced
- [x] File compiles without errors

---

### T-04.2 / T-04.3 — Google Auth API Handler

**IMPLEMENT:**
1. Add `POST /api/v1/auth/google` to `auth.routes.ts` (public, no auth middleware)
2. Add `googleAuth` handler to `auth.controller.ts`:
   - Import `OAuth2Client` from `google-auth-library`
   - Verify `idToken` with `client.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID })`
   - Extract `email`, `name`, `sub` (googleId) from payload
   - `prisma.user.upsert({ where: { email }, update: { emailVerifiedAt: emailVerifiedAt ?? now() }, create: { email, name, emailVerifiedAt: now(), password: await bcrypt.hash(randomUUID(), 12), role: 'user', status: 'active' } })`
   - Sign JWT pair and return

**VERIFY:**
```bash
# Route exists
curl -s -X POST http://localhost:4000/api/v1/auth/google \
  -H "Content-Type: application/json" \
  -d '{"idToken":"invalid"}'
# Must return 400 or 401 (not 404) — invalid token error, not missing route

# With valid Google ID token (from browser test):
# POST /api/v1/auth/google → { data: { user, token, refreshToken } }
# DB: SELECT email, email_verified_at FROM users WHERE email = '{google_email}';
# email_verified_at must be non-null
```

**DONE WHEN:**
- [x] Route registered (no 404)
- [x] Invalid `idToken` returns error (not 500)
- [x] Valid Google sign-in creates/finds user with `emailVerifiedAt` set
- [x] No duplicate users created for same email

---

## T-05 — R2 Storage Client (Module 1.2.3)

### T-05.1 Create `apps/api/src/lib/storage.ts`

**IMPLEMENT:**
1. Initialize `S3Client` with `endpoint: process.env.R2_ENDPOINT`, `region: 'auto'`, R2 credentials
2. Export `uploadFile(key: string, buffer: Buffer, contentType: string): Promise<string>` — returns public URL `{R2_PUBLIC_URL}/{key}`
3. Export `deleteObject(key: string): Promise<void>`
4. Export `getPresignedUploadUrl(key: string, contentType: string, expiresIn: number): Promise<string>`

**VERIFY:**
```bash
cd apps/api && pnpm build
grep -n "uploadFile\|deleteObject\|getPresignedUploadUrl" apps/api/src/lib/storage.ts
# Must show all 3 exports

# Integration test (requires real R2 credentials in .env):
node -e "
const { uploadFile, deleteObject } = require('./apps/api/dist/lib/storage');
const buf = Buffer.from('test content');
uploadFile('test/hello.txt', buf, 'text/plain')
  .then(url => { console.log('uploaded:', url); return deleteObject('test/hello.txt'); })
  .then(() => console.log('deleted OK'))
  .catch(e => console.error('R2 error:', e.message));
"
```

**DONE WHEN:**
- [x] All 3 functions exported and typed
- [x] `uploadFile` returns `{R2_PUBLIC_URL}/{key}` format URL
- [x] File compiles without errors
- [x] Integration test uploads and deletes successfully against real R2 bucket

---

## T-06 — User Profile API (Module 1.2.3)

### T-06.1 Extend `apps/api/src/types/dto.ts`

**IMPLEMENT:**
1. Add `AiSettingsDto` interface (see design.md DTO Type Definitions section)
2. Add `ConsentDto` interface

**VERIFY:**
```bash
cd apps/api && pnpm build
grep -n "AiSettingsDto\|ConsentDto" apps/api/src/types/dto.ts
# Must show both interfaces
```

**DONE WHEN:**
- [x] `AiSettingsDto` and `ConsentDto` exported from `dto.ts`
- [x] File compiles without errors

---

### T-06.2 / T-06.3 — Profile Routes and Controller

**IMPLEMENT:**
1. Create `apps/api/src/routes/profile.routes.ts` — all routes behind `authMiddleware`:
   - `GET /` → getProfile
   - `PUT /` → updateProfile
   - `PUT /password` → updatePassword
   - `POST /avatar` → uploadAvatar (multer middleware)
   - `DELETE /avatar` → deleteAvatar
   - `GET /ai-settings` → getAiSettings
   - `PUT /ai-settings` → updateAiSettings
2. Create `apps/api/src/controllers/profile.controller.ts` with all handlers

**VERIFY:**
```bash
TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

curl -s http://localhost:4000/api/v1/profile \
  -H "Authorization: Bearer $TOKEN"
# Must return 200 with { data: { user, aiSettings, consents } }

curl -s -X PUT http://localhost:4000/api/v1/profile \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated Name"}'
# Must return 200 with { data: { user } } where user.name = "Updated Name"

# Verify in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT name FROM users WHERE email = 'admin@webswiftai.local';"
# Must return: Updated Name

# Test password change — wrong current password
curl -s -X PUT http://localhost:4000/api/v1/profile/password \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"currentPassword":"WrongPass","newPassword":"NewPass123!"}'
# Must return 401 with error.code = "auth/wrong_password"

# Test password change — correct current password
curl -s -X PUT http://localhost:4000/api/v1/profile/password \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"currentPassword":"admin123!","newPassword":"NewAdmin123!"}'
# Must return 200

# Verify login works with new password
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"NewAdmin123!"}'
# Must return 200 with token pair
```

**DONE WHEN:**
- [x] `GET /profile` returns user + aiSettings + consents
- [x] `PUT /profile` updates name/locale in DB
- [x] `PUT /profile/password` returns 401 for wrong current password
- [x] `PUT /profile/password` updates password and login works with new password
- [x] All routes return 401 without auth token

---

### T-06.4 — Avatar Upload and Delete

**IMPLEMENT:**
1. Configure multer: `memoryStorage()`, `limits: { fileSize: 2 * 1024 * 1024 }` (2MB)
2. Validate MIME type: allow only `image/jpeg`, `image/png`, `image/webp`, `image/gif`
3. Generate key: `avatars/{userId}/{uuid}.{ext}`
4. Call `storage.uploadFile(key, buffer, contentType)`
5. If `user.avatar` is set, call `storage.deleteObject(oldKey)` (extract key from old URL)
6. Update `user.avatar = {R2_PUBLIC_URL}/{key}`
7. Return `{ data: { avatarUrl } }`
8. Implement `DELETE /profile/avatar`: delete from R2, set `user.avatar = null`

**VERIFY:**
```bash
TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

curl -s -X POST http://localhost:4000/api/v1/profile/avatar \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/test-image.jpg"
# Must return 200 with { data: { avatarUrl: "https://storage.yourplatform.com/avatars/..." } }

# Verify in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT avatar FROM users WHERE email = 'admin@webswiftai.local';"
# Must return the R2 public URL

# Verify file exists in R2 (check via R2 dashboard or presigned URL)

# Test file too large (>2MB)
curl -s -X POST http://localhost:4000/api/v1/profile/avatar \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/large-file.jpg"
# Must return 400 error

# Test invalid MIME type
curl -s -X POST http://localhost:4000/api/v1/profile/avatar \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/document.pdf"
# Must return 400 error

# Test DELETE avatar
curl -s -X DELETE http://localhost:4000/api/v1/profile/avatar \
  -H "Authorization: Bearer $TOKEN"
# Must return 200

# Verify avatar cleared in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT avatar FROM users WHERE email = 'admin@webswiftai.local';"
# Must return NULL
```

**DONE WHEN:**
- [x] Avatar uploaded to R2 at `avatars/{userId}/{uuid}.{ext}`
- [x] `user.avatar` updated in DB with public URL
- [x] Old avatar deleted from R2 when uploading new one
- [x] Files >2MB rejected with 400
- [x] Non-image MIME types rejected with 400
- [x] DELETE /profile/avatar removes file from R2 and sets DB avatar to NULL

---

### T-06.5 / T-06.6 — AI Settings

**IMPLEMENT:**
1. `PUT /profile/ai-settings`: for each API key field present in request body, call `encrypt(key)` before storing; upsert `UserAiSettings` record
2. `GET /profile/ai-settings`: query `UserAiSettings`; return `has*` boolean flags (never raw key values)

**VERIFY:**
```bash
TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

curl -s -X PUT http://localhost:4000/api/v1/profile/ai-settings \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"openaiApiKey":"sk-test-key-12345","preferredProvider":"openai"}'
# Must return 200

# Verify DB value is NOT plaintext
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT openai_api_key FROM user_ai_settings LIMIT 1;"
# Must return encrypted value (3 colon-separated base64 parts), NOT "sk-test-key-12345"

curl -s http://localhost:4000/api/v1/profile/ai-settings \
  -H "Authorization: Bearer $TOKEN"
# Must return: { data: { hasOpenaiKey: true, hasAnthropicKey: false, ... } }
# Must NOT contain "openaiApiKey" with actual key value
```

**DONE WHEN:**
- [x] DB stores encrypted value (not plaintext) for API keys
- [x] `GET /ai-settings` returns `hasOpenaiKey: true` after saving a key
- [x] `GET /ai-settings` never returns raw key values

---

## T-07 — User Profile Frontend (Module 1.2.3)

### T-07.1 Create shadcn UI Components

**IMPLEMENT:**
Create the following in `apps/web/components/ui/`:
- `avatar.tsx` — circular avatar with fallback initials
- `tabs.tsx` — tab container with tab list and tab panels
- `textarea.tsx` — multi-line text input
- `switch.tsx` — toggle switch
- `select.tsx` — dropdown select

All components must use CSS custom properties from `globals.css`.

**VERIFY:**
```bash
cd apps/web && pnpm build
# Must compile without TypeScript errors
ls apps/web/components/ui/avatar.tsx apps/web/components/ui/tabs.tsx \
   apps/web/components/ui/textarea.tsx apps/web/components/ui/switch.tsx \
   apps/web/components/ui/select.tsx
# All 5 files must exist
```

**DONE WHEN:**
- [x] All 5 components created and compile without errors
- [x] Components use CSS custom properties (no hardcoded hex colors)

---

### T-07.2 Create `apps/web/app/dashboard/settings/page.tsx`

**IMPLEMENT:**
1. Render 3-tab layout using `tabs.tsx` component:
   - Tab 1 "Profile" (active): name field, locale selector, avatar upload/remove
   - Tab 2 "AI Settings" (active): navigates to `/dashboard/settings/ai` on click
   - Tab 3 "Notifications" (disabled): renders tab but `disabled={true}`, shows "Coming soon" badge inline, cursor: not-allowed
2. Profile tab: `GET /api/v1/profile` on load; `PUT /api/v1/profile` on save; `POST /profile/avatar` for upload; `DELETE /profile/avatar` for remove
3. Avatar preview: show current avatar or initials fallback; show upload button; show remove button if avatar set
4. Stitch: `profile_settings/`

**VERIFY:**
```
Browser: navigate to http://localhost:3000/dashboard/settings
→ 3 tabs visible: Profile, AI Settings, Notifications
→ Notifications tab is visually disabled with "Coming soon" badge
→ Clicking Notifications tab does nothing
→ Profile tab shows name field pre-filled with current user name
→ Change name → Save → success toast → DB updated
→ Upload avatar → preview shown → DB updated with R2 URL
→ Remove avatar → avatar cleared
```

**DONE WHEN:**
- [x] 3 tabs render correctly
- [x] Notifications tab is disabled with "Coming soon" badge
- [x] Profile form saves name/locale to API
- [x] Avatar upload shows preview and updates DB
- [x] Design matches Stitch `profile_settings/`

---

### T-07.3 Create `apps/web/app/dashboard/settings/ai/page.tsx`

**IMPLEMENT:**
1. `GET /api/v1/profile/ai-settings` on load
2. Provider selector (OpenAI, Anthropic, Grok, DeepSeek, ZhipuAI)
3. API key inputs: masked (`type="password"`); show "Saved" indicator if `has*Key === true`; clear input means "don't change"; non-empty input means "update key"
4. Sound preferences: `soundsEnabled` toggle, `soundStyle` select, `soundVolume` slider
5. `PUT /api/v1/profile/ai-settings` on save
6. Stitch: `ai_settings_updated/` (PRIMARY — includes ZhipuAI + credit badges)

**VERIFY:**
```
Browser: navigate to http://localhost:3000/dashboard/settings/ai
→ Page renders with provider selector and 5 API key inputs
→ After saving a key: input shows "Saved" indicator (not the actual key)
→ Sound preferences section visible with toggle and controls
→ Save → success toast
→ DB: encrypted value stored (verified via psql in T-06.5)
```

**DONE WHEN:**
- [x] Provider selector and all 5 key inputs render
- [x] "Saved" indicator shown for keys that have been set
- [x] Raw key values never displayed in UI
- [x] Sound preferences save correctly
- [x] Design matches Stitch `ai_settings_updated/`

---

## T-08 — Admin Scaffold (Module 1.2.4)

### T-08.1 Create `apps/api/src/middleware/admin.middleware.ts`

**IMPLEMENT:**
1. Check `req.user.role === 'admin'`
2. If not admin: return `res.status(403).json({ error: { code: "auth/forbidden", message: "Admin access required" } })`
3. If admin: call `next()`
4. Must be used AFTER `authMiddleware` (requires `req.user` to be set)

**VERIFY:**
```bash
# Non-admin user
USER_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Password123!"}' | jq -r '.data.token')

curl -s http://localhost:4000/api/v1/admin/stats/overview \
  -H "Authorization: Bearer $USER_TOKEN"
# Must return 403: {"error":{"code":"auth/forbidden","message":"Admin access required"}}

# Admin user
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

curl -s http://localhost:4000/api/v1/admin/stats/overview \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Must return 200 with stats data
```

**DONE WHEN:**
- [x] Non-admin request returns 403 JSON (not redirect, not 401)
- [x] Admin request passes through to handler
- [x] Response body matches exact format: `{ error: { code: "auth/forbidden", ... } }`

---

### T-08.2 / T-08.3 — Admin Routes and Stats Controller

**IMPLEMENT:**
1. Create `apps/api/src/routes/admin.routes.ts` — apply `authMiddleware` then `adminMiddleware` to all routes; add `GET /stats/overview`
2. Create `apps/api/src/controllers/admin/stats.controller.ts`:
   - `totalUsers`: `prisma.user.count()`
   - `activeSubscriptions`: `prisma.subscription.count({ where: { status: 'active' } })`
   - `mrr`: sum of active subscription amounts
   - `buildsToday`: `prisma.buildCreditUsage.count({ where: { createdAt: { gte: startOfDay } } })`
   - `creditsUsedToday`: sum of `amount` from `buildCreditUsage` where `createdAt >= startOfDay`
   - `newUsersThisWeek`: users created in last 7 days
   - `dailyRevenue`: last 30 days grouped by date from `transactions`
   - `dailyBuilds`: last 30 days grouped by date from `buildCreditUsage`

**VERIFY:**
```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

curl -s http://localhost:4000/api/v1/admin/stats/overview \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq .
# Must return object with all fields: totalUsers, activeSubscriptions, mrr,
# buildsToday, creditsUsedToday, newUsersThisWeek, dailyRevenue[], dailyBuilds[]

# Verify totalUsers matches DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT COUNT(*) FROM users;"
# Count must match totalUsers in API response
```

**DONE WHEN:**
- [x] `GET /admin/stats/overview` returns all required fields
- [x] `totalUsers` matches actual DB count
- [x] `dailyRevenue` and `dailyBuilds` are arrays with 30 entries
- [x] Non-admin returns 403

---

### T-08.5 through T-08.11 — Admin Frontend

**IMPLEMENT:**
1. Create shadcn components: `table.tsx`, `badge.tsx`, `skeleton.tsx`, `dropdown-menu.tsx`
2. Create `DataTable.tsx`: TanStack Table, server-side pagination, debounced search (300ms), row hover actions (opacity-0 → opacity-100 on group-hover), skeleton loading (5 rows), empty state
3. Create `StatsCard.tsx`: icon, value, label, trend indicator (up/down arrow + percentage)
4. Create `AdminSidebar.tsx`: all nav links from design.md Admin Shell Design section
5. Create `apps/web/app/admin/layout.tsx`: server component; check session role; redirect non-admin to `/dashboard`; render AdminSidebar + main content
6. Create `apps/web/app/admin/page.tsx`: fetch `GET /admin/stats/overview`; render StatsCard grid + revenue chart (recharts) + builds chart (recharts)
7. Create `apps/web/types/admin.ts`: `AdminUserDto`, `AdminStatsDto`
8. Stitch: `admin_overview_with_analytics/` (PRIMARY)

**VERIFY:**
```
Browser (as admin): navigate to http://localhost:3000/admin
→ Admin layout renders with AdminSidebar
→ Stats cards show real numbers from DB
→ Revenue chart renders (recharts LineChart or BarChart)
→ Builds chart renders

Browser (as non-admin): navigate to http://localhost:3000/admin
→ Redirected to /dashboard

Browser (as non-admin): curl GET /api/v1/admin/stats/overview
→ 403 JSON response
```

**DONE WHEN:**
- [x] Admin layout renders with sidebar for admin users
- [x] Non-admin users redirected to `/dashboard`
- [x] Stats cards show real data from API
- [x] Revenue and builds charts render with recharts
- [x] Design matches Stitch `admin_overview_with_analytics/`

---

## T-09 — Admin Users (Module 1.2.5)

### T-09.1 Create `apps/api/src/services/audit.service.ts`

**IMPLEMENT:**
1. Export `createAuditLog(params: { event: string, userId: string, auditableType: string, auditableId: string, metadata?: object }): Promise<void>`
2. Writes to `audit_logs` table via Prisma

**VERIFY:**
```bash
cd apps/api && pnpm build
grep -n "createAuditLog" apps/api/src/services/audit.service.ts
# Must show exported function

# After impersonation test (T-09.3), verify:
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT event, user_id, auditable_type, auditable_id FROM audit_logs WHERE event = 'admin.impersonate' LIMIT 1;"
# Must return 1 row
```

**DONE WHEN:**
- [x] `createAuditLog` exported and typed
- [x] Writes to `audit_logs` table (verified via psql after impersonation)

---

### T-09.2 / T-09.3 / T-09.4 — Users Controller

**IMPLEMENT:**
1. `listUsers`: paginated query with `search` (name/email ILIKE), `role`, `status`, `planId` filters
2. `createUser`: create user with `emailVerifiedAt = now()` (bypasses verification)
3. `updateUser`: update `name`, `email`, `role`, `status`, `planId`, `buildCredits`
4. `impersonateUser`: sign JWT `{ sub: targetUserId, impersonatedBy: adminId, email, role }`; call `auditService.createAuditLog({ event: 'admin.impersonate', userId: adminId, auditableType: 'User', auditableId: targetUserId })`; return `{ data: { token, refreshToken } }`
5. `exitImpersonation`: verify `req.user.impersonatedBy` exists; load admin user by `impersonatedBy` id; sign new JWT for admin; return `{ data: { token, refreshToken } }`
6. `adjustCredits`: `user.buildCredits = Math.max(0, user.buildCredits + amount)`

**VERIFY:**
```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

# List users
curl -s "http://localhost:4000/api/v1/admin/users?page=1&perPage=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.meta'
# Must return: { page: 1, perPage: 10, total: N }

# Get a user ID for impersonation test
USER_ID=$(curl -s "http://localhost:4000/api/v1/admin/users?page=1&perPage=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.data[0].id')

# Impersonate
IMPERSONATE_RESP=$(curl -s -X POST "http://localhost:4000/api/v1/admin/users/$USER_ID/impersonate" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
echo $IMPERSONATE_RESP | jq '.data.token' # Must return a token

# Decode JWT and check impersonatedBy claim
IMPERSONATE_TOKEN=$(echo $IMPERSONATE_RESP | jq -r '.data.token')
echo $IMPERSONATE_TOKEN | cut -d. -f2 | base64 -d 2>/dev/null | jq .
# Must show: { "sub": "...", "impersonatedBy": "admin-user-id", ... }

# Verify AuditLog created
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT event, auditable_id FROM audit_logs WHERE event = 'admin.impersonate' ORDER BY created_at DESC LIMIT 1;"
# Must return 1 row with auditable_id = $USER_ID

# Exit impersonation
curl -s -X POST http://localhost:4000/api/v1/admin/impersonate/exit \
  -H "Authorization: Bearer $IMPERSONATE_TOKEN" | jq '.data.token'
# Must return a new token (admin's token)
```

**DONE WHEN:**
- [x] `GET /admin/users` returns paginated list with meta
- [x] `POST /admin/users/:id/impersonate` returns JWT with `impersonatedBy` claim
- [x] AuditLog record created in DB for every impersonation
- [x] `POST /admin/impersonate/exit` returns admin JWT
- [x] `adjustCredits` cannot go below 0

---

### T-09.5 — Suspend User with Redis Invalidation

**IMPLEMENT:**
1. `suspendUser`: set `user.status = 'suspended'` in DB
2. Call `redis.del('user_tokens:{userId}')` to invalidate all active sessions
3. Note: login/refresh handlers must also maintain `user_tokens:{userId}` Set (add token on login, remove on logout/rotation) — update those handlers accordingly

**VERIFY:**
```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

# Login as test user to get their token
TEST_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Password123!"}' | jq -r '.data.token')

# Get test user ID
TEST_USER_ID=$(curl -s http://localhost:4000/api/v1/auth/me \
  -H "Authorization: Bearer $TEST_TOKEN" | jq -r '.data.user.id')

# CRITICAL: Verify user_tokens Set was created by login handler (confirms SADD is working)
docker exec $(docker compose ps -q redis) redis-cli SMEMBERS "user_tokens:$TEST_USER_ID"
# Must return at least 1 token (not empty) — if empty, SADD was not added to login handler

# Verify test user can access /me before suspend
curl -s http://localhost:4000/api/v1/auth/me \
  -H "Authorization: Bearer $TEST_TOKEN"
# Must return 200

# Suspend the user
curl -s -X POST "http://localhost:4000/api/v1/admin/users/$TEST_USER_ID/suspend" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Must return 200

# Verify status in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT status FROM users WHERE id = '$TEST_USER_ID';"
# Must return: suspended

# Verify Redis key deleted
docker exec $(docker compose ps -q redis) redis-cli EXISTS "user_tokens:$TEST_USER_ID"
# Must return: 0 (key deleted)
```

**DONE WHEN:**
- [x] `user.status` set to `suspended` in DB
- [x] `user_tokens:{userId}` Redis key deleted on suspend
- [x] Suspended user's existing JWT still technically valid (JWT is stateless) but refresh tokens invalidated

---

### T-09.6 — Admin User Routes

**IMPLEMENT:**
Add to `apps/api/src/routes/admin.routes.ts`:
- `GET /users` → listUsers
- `POST /users` → createUser
- `PUT /users/:id` → updateUser
- `POST /users/:id/suspend` → suspendUser
- `POST /users/:id/impersonate` → impersonateUser
- `POST /impersonate/exit` → exitImpersonation (uses `authMiddleware` only, not `adminMiddleware`)
- `POST /users/:id/build-credits/adjust` → adjustCredits
- `DELETE /users/:id` → deleteUser

**VERIFY:**
```bash
# All routes return non-404 for admin
ADMIN_TOKEN=...
curl -s "http://localhost:4000/api/v1/admin/users" -H "Authorization: Bearer $ADMIN_TOKEN"
# Must return 200 (not 404)

# Regular user token (not impersonating) calling exit must fail
USER_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Password123!"}' | jq -r '.data.token')

curl -s -X POST http://localhost:4000/api/v1/admin/impersonate/exit \
  -H "Authorization: Bearer $USER_TOKEN"
# Must return 400 or 401 (impersonatedBy claim not present) — NOT 200
```

**DONE WHEN:**
- [x] All 8 routes registered
- [x] `POST /impersonate/exit` uses only `authMiddleware` (not `adminMiddleware`) — impersonated user is not admin

---

### T-09.7 through T-09.10 — Admin Users Frontend

**IMPLEMENT:**
1. `UserActionsMenu.tsx`: dropdown with Edit, Suspend/Activate, Impersonate, Adjust Credits actions
2. `apps/web/app/admin/users/page.tsx`: DataTable with columns: name, email, role badge, status badge, plan, credits, created date; row actions via UserActionsMenu; Stitch: `admin_users/`
3. `apps/web/app/admin/users/[id]/page.tsx`: edit form, credit adjustment input, subscription history; Stitch: `admin_user_detail/`
4. Modify `apps/web/app/dashboard/layout.tsx`: check session for `impersonatedBy` claim; if present, render amber ImpersonationBanner above page content; banner shows user name + email; "Exit impersonation" button calls `POST /api/v1/admin/impersonate/exit`, updates session, redirects to `/admin/users`; Stitch: `admin_landing_editor_impersonation_active/`

**VERIFY:**
```
Browser (as admin): navigate to http://localhost:3000/admin/users
→ DataTable renders with user list
→ Row actions dropdown shows Edit, Suspend, Impersonate, Adjust Credits
→ Click Impersonate → redirected to /dashboard with amber banner visible
→ Banner shows "You are viewing as {name} ({email})"
→ Click "Exit impersonation" → redirected to /admin/users, banner gone

Browser: navigate to http://localhost:3000/admin/users/{id}
→ Edit form pre-filled with user data
→ Credit adjustment input visible
```

**DONE WHEN:**
- [x] Users DataTable renders with all columns
- [x] Impersonation banner visible in dashboard during impersonation
- [x] "Exit impersonation" returns to admin session
- [x] Design matches Stitch `admin_users/`, `admin_user_detail/`, `admin_landing_editor_impersonation_active/`

---

## T-10 — System Settings (Module 1.2.6)

### T-10.1 Create `apps/api/src/controllers/admin/settings.controller.ts`

**IMPLEMENT:**
1. `getSettings`: query all `system_settings` records; group by `group` field; return grouped object
2. `updateSettingsGroup(group)`: for each key-value in request body, upsert `system_settings` record: `prisma.systemSetting.upsert({ where: { key }, create: { key, group, value }, update: { value } })` — key is stored as the bare key (e.g. "app_name"), group column holds the group name (e.g. "general"), NOT prefixed keys like "general.app_name"

**VERIFY:**
```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

curl -s http://localhost:4000/api/v1/admin/settings \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq 'keys'
# Must return array of group names: ["ai","auth","billing","domains","email","gdpr","general","integrations","referral"]

curl -s -X PUT http://localhost:4000/api/v1/admin/settings/general \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"app_name":"TestApp","support_email":"support@test.com"}'
# Must return 200

# Verify in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT key, value, \"group\" FROM system_settings WHERE key = 'app_name';"
# Must return row with key='app_name', group='general', value='TestApp'
```

**DONE WHEN:**
- [x] `GET /admin/settings` returns all 9 groups
- [x] `PUT /admin/settings/general` persists values to `system_settings` table
- [x] Upsert is idempotent (running twice doesn't duplicate rows)

---

### T-10.2 — System Status Handler

**IMPLEMENT:**
1. Create handler for `GET /api/v1/system/status` as a PUBLIC route (no auth middleware)
2. Query `system_settings` for `maintenance_mode` and `maintenance_message` keys
3. Return `{ data: { maintenance: boolean, message: string | null } }`
4. This handler will be mounted in index.ts by T-10.3 (NOT inside admin.routes.ts)

**VERIFY:**
```bash
curl -s http://localhost:4000/api/v1/system/status
# Must return 200: {"data":{"maintenance":false,"message":null}}

# Set maintenance mode via settings
ADMIN_TOKEN=...
curl -s -X PUT http://localhost:4000/api/v1/admin/settings/general \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"maintenance_mode":true,"maintenance_message":"We are upgrading the system"}'

curl -s http://localhost:4000/api/v1/system/status
# Must return: {"data":{"maintenance":true,"message":"We are upgrading the system"}}
```

**DONE WHEN:**
- [x] Endpoint accessible without auth token
- [x] Returns `maintenance: false` by default
- [x] Returns `maintenance: true` after setting `maintenance_mode = true`

---

### T-10.3 — Admin Settings Routes

**IMPLEMENT:**
Add to `apps/api/src/routes/admin.routes.ts`:
- `GET /settings` → getSettings
- `PUT /settings/:group` → updateSettingsGroup

Mount `GET /api/v1/system/status` directly in `apps/api/src/index.ts` as a PUBLIC route (NOT inside admin.routes.ts):
- Example: `app.get('/api/v1/system/status', systemStatusHandler)`
- This ensures the route is accessible without authentication for Next.js middleware

**VERIFY:**
```bash
# System status is public
curl -s http://localhost:4000/api/v1/system/status
# Must return 200 (no auth required)

# Settings endpoints require admin
ADMIN_TOKEN=...
curl -s http://localhost:4000/api/v1/admin/settings \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Must return 200 with all 9 groups
```

**DONE WHEN:**
- [x] `GET /admin/settings` and `PUT /admin/settings/:group` registered in admin.routes.ts
- [x] `GET /api/v1/system/status` mounted in index.ts as public route (not behind admin middleware)

---

### T-10.4 — Maintenance Mode Middleware (Next.js)

**IMPLEMENT:**
1. Create `apps/web/middleware.ts` (new file — does not exist in Sprint 1)
2. Add maintenance check:
   - Fetch `GET /api/v1/system/status` with 60-second cache (`next: { revalidate: 60 }`)
   - If `maintenance === true` AND user is not admin (check session role):
     - Redirect to `/maintenance`
   - Admin users bypass maintenance mode entirely
3. Exclude `/maintenance`, `/api/*`, `/install` from maintenance redirect

**NOTE:** This file will be extended in Sprint 5 for subdomain routing. Do NOT add any subdomain logic now — Sprint 5 scope only.

**VERIFY:**
```
# Set maintenance_mode = true via API (T-10.2 verify step)

Browser (as non-admin or logged out):
→ Navigate to http://localhost:3000/dashboard
→ Must redirect to http://localhost:3000/maintenance

Browser (as admin):
→ Navigate to http://localhost:3000/dashboard
→ Must NOT redirect — dashboard loads normally

# Unset maintenance_mode
Browser (as non-admin):
→ Navigate to http://localhost:3000/dashboard
→ Must load normally (no redirect)
```

**DONE WHEN:**
- [x] Non-admin users redirected to `/maintenance` when `maintenance_mode = true`
- [x] Admin users unaffected by maintenance mode
- [x] `/maintenance` page itself not redirected (no infinite loop)

---

### T-10.5 through T-10.7 — Settings Frontend

**IMPLEMENT:**
1. `apps/web/app/maintenance/page.tsx`: full-page centered layout (no sidebar, no nav); shows maintenance message from `GET /api/v1/system/status`; Stitch: `maintenance_mode/` (PRIMARY)
2. `SettingsTabs.tsx`: 9-tab form; each tab has its own Save button; dirty state detection (Save only appears when values differ from loaded); success toast on save; sensitive fields (`smtp_pass`, `resend_api_key`) use `type="password"`, never pre-filled
3. `apps/web/app/admin/settings/page.tsx`: renders SettingsTabs; loads all settings on mount; Stitch: `admin_settings/`

**VERIFY:**
```
Browser: navigate to http://localhost:3000/maintenance
→ Full-page maintenance message renders (no sidebar)
→ Message text matches what was set in system_settings

Browser (as admin): navigate to http://localhost:3000/admin/settings
→ 9 tabs visible
→ General tab: change app_name → Save button appears
→ Click Save → success toast → DB updated
→ Email tab: smtp_pass field is type="password" and empty (not pre-filled)
```

**DONE WHEN:**
- [x] Maintenance page renders without sidebar
- [x] Settings page shows 9 tabs
- [x] Save button only appears when form is dirty
- [x] Sensitive fields never pre-filled with actual values
- [x] Design matches Stitch `maintenance_mode/` and `admin_settings/`

---

## T-11 — Installer Wizard (Module 1.2.7)

### T-11.1 — Install Routes

**IMPLEMENT:**
Create `apps/api/src/routes/install.routes.ts`:
- All routes check `system_settings.installer_complete === true` → return 403 if already installed
- Also check `INSTALLER_ENABLED !== 'true'` env var → return 403
- `GET /status` → getInstallStatus
- `POST /database` → testDatabase
- `POST /admin` → createAdminUser
- `POST /complete` → completeInstall

**VERIFY:**
```bash
# Routes registered (verified in T-11.2 after controller is created)
```

**DONE WHEN:**
- [x] All 4 routes registered with install guard checks

---

### T-11.2 — Install Controller

**IMPLEMENT:**
Create `apps/api/src/controllers/install.controller.ts`:
- `getInstallStatus`: return `{ data: { installed: false, step: 1 } }` (or current step from settings)
- `testDatabase`: test DB connection with `prisma.$queryRaw('SELECT 1')`; return `{ data: { success: true } }`
- `createAdminUser`: check if admin already exists (`prisma.user.findFirst({ where: { role: 'admin' } })`); if exists, skip creation and return success (installer can be re-run safely); else create admin user + seed system settings with `appName`, `appUrl`
- `completeInstall`: upsert `system_settings` key `installer_complete = true`

**VERIFY:**
```bash
# Fresh state (installer_complete not set)
curl -s http://localhost:4000/api/v1/install/status
# Must return 200: {"data":{"installed":false,"step":1}}

curl -s -X POST http://localhost:4000/api/v1/install/database \
  -H "Content-Type: application/json" \
  -d '{"databaseUrl":"postgresql://webswiftai:webswiftai@localhost:5432/webswiftai_dev"}'
# Must return 200: {"data":{"success":true}}

curl -s -X POST http://localhost:4000/api/v1/install/complete
# Must return 200: {"data":{"success":true}}

# After complete
curl -s http://localhost:4000/api/v1/install/status
# Must return 403

# Verify in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT value FROM system_settings WHERE key = 'installer_complete';"
# Must return: true
```

**DONE WHEN:**
- [x] `GET /install/status` returns `{ installed: false }` before completion
- [x] `POST /install/complete` sets `installer_complete = true` in DB
- [x] After completion, all install endpoints return 403
- [x] `INSTALLER_ENABLED=false` causes all endpoints to return 403

---

### T-11.4 Create `apps/web/app/install/page.tsx`

**IMPLEMENT:**
1. On page load: call `GET /api/v1/install/status`; if 403, redirect to `/login`
2. 4-step wizard with step indicator (numbered circles + connecting line)
3. Step 1 (Welcome): intro text, "Get Started" button; Stitch: `installer_welcome_step_1/`
4. Step 2 (Database): database URL input; "Test Connection" calls `POST /install/database`; show success/error; "Next" only enabled after successful test; Stitch: `installer_database_step_2/`
5. Step 3 (Admin User): name, email, password, app name, app URL inputs; "Create Admin" calls `POST /install/admin`; Stitch: `installer_admin_step_3/`
6. Step 4 (Complete): calls `POST /install/complete` on mount; shows success message; "Go to Login" button → `/login`; Stitch: `installer_complete_step_4/`

**VERIFY:**
```
Browser: navigate to http://localhost:3000/install
→ Step 1 renders with welcome content
→ Click "Get Started" → Step 2 renders
→ Enter DB URL → "Test Connection" → success indicator → "Next" enabled
→ Fill admin form → "Create Admin" → Step 4 renders
→ "Go to Login" → redirected to /login

# After completion:
Browser: navigate to http://localhost:3000/install
→ Redirected to /login (403 from API)
```

**DONE WHEN:**
- [x] 4-step wizard renders with step indicator
- [x] Step 2 "Next" only enabled after successful DB test
- [x] After `POST /install/complete`, navigating to `/install` redirects to `/login`
- [x] Design matches all 4 Stitch designs

---

## T-12 — Admin Landing Editor (Module 1.2.8)

### T-12.1 / T-12.2 / T-12.3 — Landing Service, Controller, Routes

**IMPLEMENT:**
1. `apps/api/src/services/landing.service.ts`:
   - `getSections()`: `prisma.landingSection.findMany({ include: { contents: true, items: true }, orderBy: { sortOrder: 'asc' } })`
   - `createSection(data)`, `updateSection(id, data)`, `deleteSection(id)`
   - `upsertContent(sectionId, locale, field, value)`: upsert `LandingContent`
   - `createItem(sectionId, data)`, `updateItem(sectionId, itemKey, data)`, `deleteItem(sectionId, itemKey)`
2. `apps/api/src/controllers/admin/landing.controller.ts`: thin handlers calling `landingService`
3. Add to `apps/api/src/routes/admin.routes.ts`:
   - `GET /landing/sections`
   - `POST /landing/sections`
   - `PUT /landing/sections/:id`
   - `DELETE /landing/sections/:id`
   - `PUT /landing/sections/:id/content`
   - `POST /landing/sections/:id/items`
   - `PUT /landing/sections/:id/items/:itemKey`
   - `DELETE /landing/sections/:id/items/:itemKey`

**VERIFY:**
```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

# Create section
SECTION=$(curl -s -X POST http://localhost:4000/api/v1/admin/landing/sections \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"type":"hero","sortOrder":1,"isEnabled":true}')
echo $SECTION | jq '.data.id'
SECTION_ID=$(echo $SECTION | jq -r '.data.id')

# Verify in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT id, type, is_enabled FROM landing_sections WHERE id = '$SECTION_ID';"
# Must return 1 row

# Get sections with nested data
curl -s http://localhost:4000/api/v1/admin/landing/sections \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.data[0].contents'
# Must return array (empty or with content)

# Upsert content
curl -s -X PUT "http://localhost:4000/api/v1/admin/landing/sections/$SECTION_ID/content" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"locale":"en","field":"title","value":"Welcome to WebSwiftAI"}'
# Must return 200

# Verify content in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT field, value FROM landing_contents WHERE section_id = '$SECTION_ID';"
# Must return: title | Welcome to WebSwiftAI

# Delete section
curl -s -X DELETE "http://localhost:4000/api/v1/admin/landing/sections/$SECTION_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Must return 200

psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT COUNT(*) FROM landing_sections WHERE id = '$SECTION_ID';"
# Must return: 0
```

**DONE WHEN:**
- [x] `POST /admin/landing/sections` creates record in DB
- [x] `GET /admin/landing/sections` returns sections with nested contents and items
- [x] `PUT /admin/landing/sections/:id/content` upserts content record
- [x] `DELETE /admin/landing/sections/:id` removes record from DB

---

### T-12.4 Create `apps/web/app/admin/landing/page.tsx`

**IMPLEMENT:**
1. Fetch `GET /api/v1/admin/landing/sections` on load
2. Render section list with enable/disable toggles and sort order controls
3. Inline content editing for each locale/field
4. Add/edit/delete items within sections
5. Stitch: `admin_landing_editor/`

**VERIFY:**
```
Browser (as admin): navigate to http://localhost:3000/admin/landing
→ Landing editor renders with section list
→ Toggle section enabled/disabled → DB updated
→ Edit content inline → save → DB updated
→ Add item → item appears in list
```

**DONE WHEN:**
- [x] Landing editor renders with all sections
- [x] Content editing works inline
- [x] Items can be added/edited/deleted
- [x] Design matches Stitch `admin_landing_editor/` editing per section (locale + field + value)
4. Add/remove items per section
5. Stitch: `admin_landing_editor/`

**VERIFY:**
```
Browser (as admin): navigate to http://localhost:3000/admin/landing
→ Landing editor renders with section list
→ Toggle section enabled/disabled → API call made → state updated
→ Edit content field → save → DB updated
```

**DONE WHEN:**
- [x] Landing editor page renders
- [x] Section CRUD operations work end-to-end
- [x] Design matches Stitch `admin_landing_editor/`

---

---

## Sprint 1 Regression Checks

**Run after all Sprint 2 tasks complete.** Sprint 2 modifies several Sprint 1 files (`auth.routes.ts`, `auth.controller.ts`, `index.ts`, `dashboard/layout.tsx`). Re-run these core Sprint 1 checks to ensure no regressions:

```bash
# Auth endpoints still work
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq '.data.token'
# Must return token

TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.token')

curl -s http://localhost:4000/api/v1/auth/me \
  -H "Authorization: Bearer $TOKEN" | jq '.data.user.email'
# Must return: "admin@webswiftai.local"

curl -s -X POST http://localhost:4000/api/v1/auth/logout \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"..."}'
# Must return 200

# Health check still works
curl -s http://localhost:4000/health
# Must return: {"db":"ok","redis":"ok"}

# Build still passes
cd apps/api && pnpm build
cd apps/web && pnpm build
# Both must compile with zero TypeScript errors
```

**Browser checks:**
- Navigate to `/login` → page renders correctly ✓
- Navigate to `/register` → page renders correctly ✓
- Navigate to `/dashboard` (not logged in) → redirects to `/login` ✓
- Login with admin credentials → redirects to `/dashboard` ✓

---

## Out of Scope — Do Not Implement

The following are explicitly excluded from Sprint 2. If any of these appear in code, revert them.

- Billing, plans, subscriptions (Sprint 3)
- Builder, chat, projects CRUD (Sprint 4)
- Publishing, custom domains (Sprint 5)
- Referrals, notifications, GDPR, multi-language, landing page public render (Sprint 6)
- Admin pages for: Plans, AI Providers, AI Builders, Subscriptions, Transactions, Plugins, Templates, Languages, Referrals, Cron Jobs (future sprints)

