# Sprint 2 Requirements — Auth Completion + Admin Core

## Sprint Overview

Sprint 2 completes the authentication flow and builds the admin core. By the end of this sprint, the platform supports full email-based auth (verification, forgot/reset password), Google OAuth, user profile management with encrypted AI API keys, an admin panel with user management and system settings, an installer wizard, and an admin-side landing page editor.

**Modules in scope:** 1.2.1 – 1.2.8  
**Sprint 1 items are complete and must NOT be re-implemented.**

---

## Sprint 1 Baseline (Already Implemented — Do Not Touch)

The following are complete and locked:

- `POST /api/v1/auth/register`, `login`, `logout`, `refresh`, `GET /api/v1/auth/me`
- JWT auth middleware (`auth.middleware.ts`)
- NextAuth credentials provider, login page, register page
- Dashboard shell layout (Sidebar, Topbar, dashboard/layout.tsx)
- `apps/web/app/globals.css` with all CSS custom properties
- All 29 Prisma models (schema.prisma is locked — changes via migrations only)

---

## Module Requirements

---

### 1.2.1 — EmailVerification

**Purpose:** Complete the auth flow with email verification, forgot password, and reset password.

#### API Endpoints

**POST /api/v1/auth/forgot-password** — public, 3/min per IP  
Request: `{ email: string }`  
Response: `{ data: { success: true } }` — always 200, never reveals if email exists  
Side effects: if email exists, sends password reset email with signed JWT token (1-hour expiry)

**POST /api/v1/auth/reset-password** — public  
Request: `{ token: string, email: string, password: string, passwordConfirmation: string }`  
Response: `{ data: { success: true } }`  
Errors: `auth/invalid_reset_token`, `auth/reset_token_expired`  
Validation: password min 8 chars, passwordConfirmation must match

**POST /api/v1/auth/verify-email** — public  
Request: `{ token: string, email: string }`  
Response: `{ data: { user: UserDto, token: string, refreshToken: string } }`  
Errors: `auth/invalid_verification_token`  
Side effects: sets `emailVerifiedAt`, sends welcome email, returns JWT pair (auto-login)

**POST /api/v1/auth/resend-verification** — jwt, 2/min per user  
Response: `{ data: { success: true } }`  
Errors: `auth/already_verified`

#### Email Service Requirements

- Primary: Resend (`RESEND_API_KEY` env var)
- Fallback: Nodemailer SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`)
- If `RESEND_API_KEY` is set, use Resend. Otherwise use SMTP.
- `FROM_EMAIL` and `FROM_NAME` env vars control the sender identity
- Email templates: password reset email, email verification email, welcome email
- Welcome email template: `packages/email-templates/src/welcome.tsx`

#### Security Requirements

- Password reset tokens: signed JWT, `purpose: 'password_reset'` claim, 1-hour expiry
- Email verification tokens: signed JWT, `purpose: 'email_verification'` claim, 24-hour expiry
- Forgot password endpoint MUST always return 200 — never reveal if email exists
- Tokens are single-use: invalidated after first successful use (store used tokens in Redis with TTL or check `passwordResetAt` timestamp)

#### Frontend Pages

- `/forgot-password` — email input form; success state shows "Check your inbox" message
- `/reset-password` — new password form; reads `?token=...&email=...` from URL; shows invalid token state if expired
- `/verify-email` — auto-submits token on load; shows success/error states

---

### 1.2.2 — SocialLogin

**Purpose:** Add Google OAuth via NextAuth and Express API user upsert.

#### API Endpoints

**POST /api/v1/auth/google** — public  
Request: `{ idToken: string }` — Google ID token from NextAuth  
Response: `{ data: { user: UserDto, token: string, refreshToken: string } }`  
Business logic:
1. Verify Google ID token
2. Find user by email — if exists, update `emailVerifiedAt` if not set
3. If new user, create with `emailVerifiedAt = now()`, random password hash, assign free plan
4. Return JWT pair

#### Requirements

- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` env vars required
- NextAuth Google provider configured in `apps/web/lib/auth.ts`
- Existing email/password user who signs in with same email via Google is merged (not duplicated)
- Google-authenticated users always have `emailVerifiedAt` set

---

### 1.2.3 — UserProfile

**Purpose:** Profile CRUD, avatar upload to R2, AI settings with encrypted API keys.

#### API Endpoints

**GET /api/v1/profile** — jwt  
Response: `{ data: { user: UserDto, aiSettings: AiSettingsDto, consents: ConsentDto[] } }`

**PUT /api/v1/profile** — jwt  
Request: `{ name?: string, locale?: string }`  
Response: `{ data: { user: UserDto } }`

**PUT /api/v1/profile/password** — jwt  
Request: `{ currentPassword: string, newPassword: string }`  
Errors: `auth/wrong_password`, `auth/weak_password`

**POST /api/v1/profile/avatar** — jwt, multipart/form-data  
Request: `file` field (image, max 2MB)  
Response: `{ data: { avatarUrl: string } }`  
Side effects: uploads to R2 at `avatars/{userId}/{uuid}.{ext}`, deletes old avatar from R2

**DELETE /api/v1/profile/avatar** — jwt  
Removes avatar from R2, sets `user.avatar = null`

**GET /api/v1/profile/ai-settings** — jwt  
Response:
```typescript
{
  data: {
    preferredProvider: string,
    preferredModel: string | null,
    hasOpenaiKey: boolean,
    hasAnthropicKey: boolean,
    hasGrokKey: boolean,
    hasDeepseekKey: boolean,
    hasZhipuKey: boolean,
    soundsEnabled: boolean,
    soundStyle: string,
    soundVolume: number
  }
}
```
Note: NEVER return actual key values — only boolean `has*` flags

**PUT /api/v1/profile/ai-settings** — jwt  
Request:
```typescript
{
  preferredProvider?: string,
  preferredModel?: string,
  openaiApiKey?: string,
  anthropicApiKey?: string,
  grokApiKey?: string,
  deepseekApiKey?: string,
  zhipuApiKey?: string,
  soundsEnabled?: boolean,
  soundStyle?: string,
  soundVolume?: number
}
```
Business logic: encrypt each API key with AES-256-GCM before storing; upsert `UserAiSettings` record

#### Encryption Requirements

- Algorithm: AES-256-GCM
- Key source: `ENCRYPTION_KEY` env var (must be 64 hex chars = 32 bytes)
- Server MUST fail to start if `ENCRYPTION_KEY` is missing or wrong length
- Storage format: `base64(iv):base64(authTag):base64(ciphertext)` stored as text in DB
- Encrypt: `openaiApiKey`, `anthropicApiKey`, `grokApiKey`, `deepseekApiKey`, `zhipuApiKey`

#### R2 Storage Requirements

- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`, `R2_ENDPOINT` env vars
- Use AWS SDK v3 S3 client with R2 endpoint
- Avatar path: `avatars/{userId}/{uuid}.{ext}`
- Public URL: `{R2_PUBLIC_URL}/avatars/{userId}/{uuid}.{ext}`

#### Frontend Pages

- `/dashboard/settings` — profile settings: name, locale, avatar upload/remove
- `/dashboard/settings/ai` — AI settings: provider selector, API key inputs (masked), sound preferences
- Use `ai_settings_updated/` Stitch design (PRIMARY — includes ZhipuAI + credit badges)

---

### 1.2.4 — AdminScaffold

**Purpose:** Admin panel layout, admin middleware, stats overview with charts.

#### API Endpoints

**GET /api/v1/admin/stats/overview** — admin  
Response:
```typescript
{
  data: {
    totalUsers: number,
    activeSubscriptions: number,
    mrr: number,
    buildsToday: number,
    creditsUsedToday: number,
    newUsersThisWeek: number,
    dailyRevenue: { date: string, amount: number }[],  // last 30 days
    dailyBuilds: { date: string, count: number }[]     // last 30 days
  }
}
```

**GET /api/v1/admin/stats/system-health** — admin  
Response:
```typescript
{
  data: {
    db: 'connected' | 'error',
    redis: 'connected' | 'error',
    nodeVersion: string,   // e.g. "v20.11.0"
    buildId: string        // git short SHA or BUILD_ID env var
  }
}
```
Used by the admin overview footer to show real DB/Redis status, Node version, and build ID.

#### Admin Middleware Requirements

- File: `apps/api/src/middleware/admin.middleware.ts`
- Checks `req.user.role === 'admin'`
- Returns `403 JSON` for API routes — never redirect
- Response: `{ error: { code: "auth/forbidden", message: "Admin access required" } }`

#### Frontend

- `/admin/layout.tsx` — admin sidebar layout, requires `role=admin`; non-admin users see 403 or redirect to `/dashboard`
- `/admin/page.tsx` — stats cards + revenue chart + builds chart
- `AdminSidebar.tsx` — all admin nav links
- `DataTable.tsx` — generic TanStack Table with server-side pagination, search, row actions
- `StatsCard.tsx` — metric card with icon, value, trend indicator
- Use `admin_overview_with_analytics/` Stitch design (PRIMARY — includes revenue + builds charts)

---

### 1.2.5 — AdminUsers

**Purpose:** Admin user management with impersonation and credit adjustment.

#### API Endpoints

**GET /api/v1/admin/users** — admin  
Query: `?page&perPage&search&role&status&planId`  
Response: `{ data: AdminUserDto[], meta: { page, perPage, total } }`

**POST /api/v1/admin/users** — admin  
Creates user directly (bypasses email verification, sets `emailVerifiedAt = now()`)

**PUT /api/v1/admin/users/:id** — admin  
Can update: `name`, `email`, `role`, `status`, `planId`, `buildCredits`

**POST /api/v1/admin/users/:id/suspend** — admin  
Sets `status = 'suspended'`  
Side effects: invalidates all user sessions (delete refresh tokens from Redis)

**POST /api/v1/admin/users/:id/impersonate** — admin  
Response: `{ data: { token: string, refreshToken: string } }` — JWT scoped to that user  
JWT payload includes: `{ sub: userId, impersonatedBy: adminId }`  
Side effects: creates `AuditLog` record with `event: 'admin.impersonate'`

**POST /api/v1/admin/impersonate/exit** — jwt (impersonation token)  
Ends impersonation session  
Response: `{ data: { token: string, refreshToken: string } }` — JWT for original admin user

**POST /api/v1/admin/users/:id/build-credits/adjust** — admin  
Request: `{ amount: number, reason: string }` — positive or negative delta  
Business logic: `user.buildCredits += amount` (cannot go below 0)

**DELETE /api/v1/admin/users/:id** — admin  
Soft delete or hard delete based on implementation

#### Self-Action Protection

All mutating endpoints MUST guard against an admin acting on their own account:

- `GET /api/v1/admin/users` — MUST exclude `req.user.id` from results (logged-in admin never appears in their own list)
- `PUT /api/v1/admin/users/:id` — returns `403` with `admin/cannot_modify_self` if `userId === req.user.id`
- `POST /api/v1/admin/users/:id/suspend` — returns `403` with `admin/cannot_modify_self` if `userId === req.user.id`
- `DELETE /api/v1/admin/users/:id` — returns `403` with `admin/cannot_modify_self` if `userId === req.user.id`

Frontend: the logged-in admin's own row in `/admin/users` MUST render a "You" badge instead of the `UserActionsMenu` dropdown.

#### Impersonation Requirements

- Impersonation JWT must include `impersonatedBy: adminId` claim
- `AuditLog` record MUST be created on every impersonation (non-negotiable)
- `AuditLog` fields: `event: 'admin.impersonate'`, `userId: adminId`, `auditableType: 'User'`, `auditableId: targetUserId`
- Impersonation banner shown on all dashboard pages when `impersonatedBy` claim is present
- "Exit impersonation" calls `POST /api/v1/admin/impersonate/exit` → redirects to `/admin/users`

#### Frontend Pages

- `/admin/users` — DataTable with columns: name, email, role badge, status badge, plan, credits, created date; row actions: edit, suspend/activate, impersonate, adjust credits
- `/admin/users/[id]` — user detail: edit form, credit adjustment, subscription history
- `UserActionsMenu.tsx` — dropdown: edit, suspend, impersonate, adjust credits
- `ImpersonationBanner` — amber banner shown on all dashboard pages during impersonation (reference: `admin_landing_editor_impersonation_active/` Stitch design)

---

### 1.2.6 — SystemSettings

**Purpose:** System settings GET/PUT for 9 groups, maintenance mode middleware.

#### API Endpoints

**GET /api/v1/admin/settings** — admin  
Response: all settings grouped by category

**PUT /api/v1/admin/settings/:group** — admin  
Groups: `general`, `email`, `ai`, `billing`, `auth`, `domains`, `gdpr`, `referral`, `integrations`  
Request: `{ [key: string]: string | number | boolean }`  
Business logic: upsert each key-value pair in `system_settings` table

**GET /api/v1/system/status** — public  
Response: `{ data: { maintenance: boolean, message: string | null } }`

#### Settings Groups and Keys

| Group | Keys |
|-------|------|
| general | `app_name`, `app_url`, `app_description`, `support_email`, `timezone`, `maintenance_mode`, `maintenance_message` |
| email | `from_email`, `from_name`, `smtp_host`, `smtp_port`, `smtp_user`, `smtp_pass` (encrypted), `resend_api_key` (encrypted) |
| ai | `default_ai_provider`, `max_iterations`, `enable_user_ai_keys` |
| billing | `currency`, `tax_rate`, `invoice_prefix`, `bank_details` |
| auth | `registration_enabled`, `email_verification_required`, `google_oauth_enabled` |
| domains | `primary_domain`, `enable_subdomains`, `enable_custom_domains` |
| gdpr | `cookie_consent_enabled`, `data_retention_days`, `deletion_grace_days` |
| referral | `referral_enabled`, `signup_bonus_amount`, `commission_rate` |
| integrations | `recaptcha_site_key`, `recaptcha_secret_key`, `ga_measurement_id` |

#### Maintenance Mode Requirements

- When `maintenance_mode` setting is `true`:
  - Next.js middleware redirects all non-admin users to `/maintenance`
  - Admin users (`role=admin`) are unaffected — they can still access all pages
  - `GET /api/v1/system/status` returns `{ maintenance: true, message: "..." }`
- Maintenance page: `/maintenance` — shown to non-admin users during maintenance
- Stitch: `maintenance_mode/` (PRIMARY)

#### Frontend

- `/admin/settings` — tabbed settings page with 9 tabs
- `SettingsTabs.tsx` — tabbed form with group-based save (each tab saves independently)
- Stitch: `admin_settings/`

---

### 1.2.7 — InstallerWizard

**Purpose:** First-run 4-step installer wizard.

#### API Endpoints

**GET /api/v1/install/status** — public  
Response: `{ data: { installed: boolean, step: number } }`  
Returns 403 if `INSTALLER_ENABLED=false` or installation already complete

**POST /api/v1/install/database** — public (only during install)  
Request: `{ databaseUrl: string }`  
Tests DB connection, runs Prisma migrations  
Response: `{ data: { success: true } }`

**POST /api/v1/install/admin** — public (only during install)  
Request: `{ name: string, email: string, password: string, appName: string, appUrl: string }`  
Creates admin user, seeds system settings  
Response: `{ data: { success: true } }`

**POST /api/v1/install/complete** — public (only during install)  
Marks installation complete: sets `INSTALLER_ENABLED=false` in DB (via `system_settings` key `installer_complete = true`)  
Response: `{ data: { success: true } }`

#### Requirements

- Wizard only accessible when `INSTALLER_ENABLED=true` env var
- After `POST /install/complete`, subsequent `GET /install/status` returns 403
- Navigating to `/install` after completion redirects to `/login`
- 4 steps: Welcome → Database → Admin User → Complete

#### Frontend

- `/install/page.tsx` — 4-step wizard with step indicator
- Stitch designs: `installer_welcome_step_1/`, `installer_database_step_2/`, `installer_admin_step_3/`, `installer_complete_step_4/`

---

### 1.2.8 — AdminLandingEditor

**Purpose:** Admin CRUD for LandingSection, LandingContent, and LandingItem records.

#### API Endpoints

**GET /api/v1/admin/landing/sections** — admin  
Response: `{ data: LandingSectionDto[] }` — includes nested content and items

**POST /api/v1/admin/landing/sections** — admin  
Request: `{ type: string, sortOrder?: number, isEnabled?: boolean, settings?: object }`

**PUT /api/v1/admin/landing/sections/:id** — admin  
Request: `{ sortOrder?, isEnabled?, settings? }`

**DELETE /api/v1/admin/landing/sections/:id** — admin

**PUT /api/v1/admin/landing/sections/:id/content** — admin  
Request: `{ locale: string, field: string, value: string }`  
Upserts a `LandingContent` record

**POST /api/v1/admin/landing/sections/:id/items** — admin  
Request: `{ locale: string, data: object, sortOrder?: number }`

**PUT /api/v1/admin/landing/sections/:id/items/:itemKey** — admin  
Request: `{ data?: object, sortOrder?: number, isEnabled?: boolean }`

**DELETE /api/v1/admin/landing/sections/:id/items/:itemKey** — admin

#### Frontend

- `/admin/landing/page.tsx` — landing page editor
- Stitch: `admin_landing_editor/`
- ImpersonationBanner reference: `admin_landing_editor_impersonation_active/`

---

## Cross-Cutting Requirements

### Environment Variables (Sprint 2 additions)

```bash
# Email
RESEND_API_KEY=""
SMTP_HOST="smtp.mailgun.org"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER=""
SMTP_PASS=""
FROM_EMAIL="noreply@yourplatform.com"
FROM_NAME="WebSwiftAI"

# Google OAuth
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# R2 Storage
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME="webswiftai-storage"
R2_PUBLIC_URL="https://storage.yourplatform.com"
R2_ENDPOINT="https://your-account-id.r2.cloudflarestorage.com"

# Encryption
ENCRYPTION_KEY="replace-with-64-char-hex-string"

# Installer
INSTALLER_ENABLED="true"

# Admin
ADMIN_EMAIL="admin@yourplatform.com"
```

### Security Requirements

- `ENCRYPTION_KEY` must be exactly 64 hex characters (32 bytes). Server MUST throw and refuse to start if missing or wrong length.
- Admin middleware returns 403 JSON — never redirect for API routes
- Forgot password always returns 200 — never reveals if email exists
- Impersonation always creates AuditLog record
- AI settings GET never returns raw API key values — only boolean `has*` flags

### Error Codes (Sprint 2 additions)

```
auth/invalid_reset_token
auth/reset_token_expired
auth/invalid_verification_token
auth/already_verified
auth/wrong_password
auth/forbidden
```

---

## Acceptance Criteria

| Module | Criterion |
|--------|-----------|
| 1.2.1 | Register → verification email sent → `/verify-email?token=...` → auto-login → dashboard |
| 1.2.1 | Forgot password → always 200 → reset email sent → `/reset-password?token=...` → password updated |
| 1.2.1 | Expired reset token returns `auth/reset_token_expired` |
| 1.2.2 | "Sign in with Google" → Google consent → user created/found → logged in |
| 1.2.2 | Google sign-in with existing email merges accounts (no duplicate) |
| 1.2.3 | Avatar upload → stored in R2 → URL returned → displayed in UI |
| 1.2.3 | AI key saved → DB value is NOT plaintext → `hasOpenaiKey: true` returned |
| 1.2.3 | Server refuses to start if `ENCRYPTION_KEY` is missing |
| 1.2.4 | Non-admin user accessing `/admin/*` API gets 403 JSON |
| 1.2.4 | Admin overview shows real stats from DB |
| 1.2.5 | Impersonate user → JWT contains `impersonatedBy` → AuditLog record created |
| 1.2.5 | Exit impersonation → original admin JWT returned |
| 1.2.5 | Suspend user → `status=suspended` in DB |
| 1.2.5 | Admin cannot suspend/delete/update their own account → 403 `admin/cannot_modify_self` |
| 1.2.5 | Admin does not appear in their own user list |
| 1.2.5 | `GET /admin/users/:id` returns `emailVerifiedAt` and `_count.projects` |
| 1.2.5 | Pagination on `/admin/users` shows sliding window around current page |
| 1.2.6 | PUT `/admin/settings/general` → value persisted in `system_settings` table | ✅ |
| 1.2.6 | `maintenance_mode=true` → non-admin users redirected to `/maintenance` | ✅ |
| 1.2.7 | Fresh install: GET `/install/status` → `{ installed: false }` |
| 1.2.7 | After complete: GET `/install/status` → 403 |
| 1.2.8 | POST `/admin/landing/sections` → record in DB |
| 1.2.8 | GET `/admin/landing/sections` → returns sections with nested content and items |
