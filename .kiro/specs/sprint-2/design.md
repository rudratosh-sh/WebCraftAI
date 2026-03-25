# Sprint 2 Design — Auth Completion + Admin Core

## Stitch Design References

All screens for Sprint 2 have Stitch designs. Open `screen.png` before writing any JSX. Use `code.html` as the HTML/CSS structure reference. Always translate Stitch hex values to DOC13 CSS custom properties.

| Stitch Folder | Screen | Module |
|---|---|---|
| `forgot_password_page/` | `/forgot-password` | 1.2.1 |
| `forgot_password_success/` | `/forgot-password` (success state) | 1.2.1 |
| `reset_password_page/` | `/reset-password` | 1.2.1 |
| `reset_password_invalid_token/` | `/reset-password` (invalid token) | 1.2.1 |
| `reset_password_success/` | `/reset-password` (success) | 1.2.1 |
| `verify_email_page/` | `/verify-email` (processing) | 1.2.1 |
| `verify_email_success/` | `/verify-email` (success) | 1.2.1 |
| `verify_email_error/` | `/verify-email` (error) | 1.2.1 |
| `profile_settings/` | `/dashboard/settings` | 1.2.3 |
| `ai_settings_updated/` | `/dashboard/settings/ai` (PRIMARY) | 1.2.3 |
| `admin_overview_with_analytics/` | `/admin` (PRIMARY) | 1.2.4 |
| `admin_users/` | `/admin/users` | 1.2.5 |
| `admin_user_detail/` | `/admin/users/[id]` | 1.2.5 |
| `admin_settings/` | `/admin/settings` | 1.2.6 |
| `admin_settings_ai_tab/` | `/admin/settings` (AI tab) | 1.2.6 |
| `admin_settings_auth_tab/` | `/admin/settings` (Auth tab) | 1.2.6 |
| `admin_settings_billing_tab/` | `/admin/settings` (Billing tab) | 1.2.6 |
| `admin_settings_domains_tab/` | `/admin/settings` (Domains tab) | 1.2.6 |
| `admin_settings_email_tab/` | `/admin/settings` (Email tab) | 1.2.6 |
| `admin_settings_gdpr_tab/` | `/admin/settings` (GDPR tab) | 1.2.6 |
| `admin_settings_integrations_tab/` | `/admin/settings` (Integrations tab) | 1.2.6 |
| `admin_settings_referral_tab/` | `/admin/settings` (Referral tab) | 1.2.6 |
| `admin_settings_clear_cache_modal/` | `/admin/settings` (Clear Cache modal) | 1.2.6 |
| `admin_settings_backup_database_popup/` | `/admin/settings` (Backup modal) | 1.2.6 |
| `admin_settings_maintenance_mode_modal/` | `/admin/settings` (Maintenance modal) | 1.2.6 |
| `maintenance_mode/` | `/maintenance` (PRIMARY) | 1.2.6 |
| `installer_welcome_step_1/` | `/install` step 1 | 1.2.7 |
| `installer_database_step_2/` | `/install` step 2 | 1.2.7 |
| `installer_admin_step_3/` | `/install` step 3 | 1.2.7 |
| `installer_complete_step_4/` | `/install` step 4 | 1.2.7 |
| `admin_landing_editor/` | `/admin/landing` | 1.2.8 |
| `admin_landing_editor_impersonation_active/` | Impersonation banner reference | 1.2.5 + 1.2.8 |

**Stitch PRIMARY rule:** `ai_settings_updated/` supersedes `ai_settings/`. `admin_overview_with_analytics/` supersedes `admin_overview/`. `maintenance_mode/` is PRIMARY for the maintenance page.

---

## New Packages (Sprint 2)

```json
// apps/api/package.json additions
"resend": "^3.x",
"nodemailer": "^6.x",
"@types/nodemailer": "^6.x",
"@aws-sdk/client-s3": "^3.x",
"@aws-sdk/s3-request-presigner": "^3.x",
"multer": "^1.x",
"@types/multer": "^1.x",
"google-auth-library": "^9.x",
"express-rate-limit": "^7.x"

// apps/web/package.json additions
"@tanstack/react-table": "^8.x",
"recharts": "^2.x"
```

```json
// packages/email-templates/package.json (new package)
"@react-email/components": "^0.x",
"react": "^19.x",
"react-dom": "^19.x"
```

---

## Rate Limiting Design

**Package:** `express-rate-limit` (already listed in New Packages)

```typescript
// apps/api/src/middleware/rateLimit.ts
import rateLimit from 'express-rate-limit';

// 3 requests per minute per IP — for forgot-password
export const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  message: { error: { code: 'auth/rate_limited', message: 'Too many requests' } },
  standardHeaders: true,
  legacyHeaders: false,
});

// 2 requests per minute per user — for resend-verification
// Applied after authMiddleware so req.user is available
export const resendVerificationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 2,
  keyGenerator: (req) => req.user?.id ?? req.ip,
  message: { error: { code: 'auth/rate_limited', message: 'Too many requests' } },
  standardHeaders: true,
  legacyHeaders: false,
});
```

Route application:
```typescript
// auth.routes.ts
router.post('/forgot-password', forgotPasswordLimiter, forgotPasswordHandler);
router.post('/resend-verification', authMiddleware, resendVerificationLimiter, resendVerificationHandler);
```

---

## Email Service Design

**File:** `apps/api/src/lib/mailer.ts`

```typescript
// Strategy: Resend if RESEND_API_KEY is set, else Nodemailer SMTP
// Both transports implement the same interface

interface MailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

// Startup check: log which transport is active
// "Email transport: Resend" or "Email transport: SMTP (host:port)"
```

**File:** `apps/api/src/services/email.service.ts`

Methods:
- `sendVerificationEmail(user, token)` — sends verification link
- `sendPasswordResetEmail(user, token)` — sends reset link (1-hour expiry)
- `sendWelcomeEmail(user)` — sent after successful email verification
- `sendAdminUserRegistered(user)` — notifies `ADMIN_EMAIL` of new registration

Token generation for emails:
```typescript
// Password reset token
const token = jwt.sign(
  { sub: user.id, email: user.email, purpose: 'password_reset' },
  process.env.JWT_SECRET,
  { expiresIn: '1h' }
);

// Email verification token
const token = jwt.sign(
  { sub: user.id, email: user.email, purpose: 'email_verification' },
  process.env.JWT_SECRET,
  { expiresIn: '24h' }
);
```

**Token single-use invalidation (Redis):**
```typescript
// After a token is successfully consumed (reset or verify), mark it used:
const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
await redis.set(`used_token:${tokenHash}`, '1', 'EX', 3600); // TTL matches token expiry

// Before processing any token, check if already used:
const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
const alreadyUsed = await redis.get(`used_token:${tokenHash}`);
if (alreadyUsed) throw new AppError('auth/invalid_reset_token', 400);
```

Email links:
- Reset: `{APP_URL}/reset-password?token={token}&email={email}`
- Verify: `{APP_URL}/verify-email?token={token}&email={email}`

---

## Google OAuth Flow

```
Browser                    Next.js (NextAuth)           Express API
  |                              |                           |
  |-- click "Sign in w/ Google" →|                           |
  |                              |-- redirect to Google ----→|
  |                              |←-- Google callback -------|
  |                              |                           |
  |                              |-- POST /api/v1/auth/google (idToken) →|
  |                              |                           |-- verify idToken with Google
  |                              |                           |-- upsert user by email
  |                              |                           |-- return JWT pair
  |                              |←-- { token, refreshToken }|
  |                              |-- store in NextAuth session|
  |←-- redirect to /dashboard --|                           |
```

**NextAuth config additions** (`apps/web/lib/auth.ts`):
```typescript
import GoogleProvider from 'next-auth/providers/google';

providers: [
  // existing credentials provider...
  GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  }),
],

callbacks: {
  async jwt({ token, account, user }) {
    // Google OAuth flow: extract idToken and call Express API
    if (account?.provider === 'google' && account.id_token) {
      // Call Express API to upsert user and get our JWT pair
      const res = await fetch(`${process.env.API_URL}/api/v1/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: account.id_token }),
      });
      const { data } = await res.json();
      token.accessToken = data.token;
      token.refreshToken = data.refreshToken;
    }
    return token;
  },
  // ... other callbacks
}
```

**CRITICAL:** In NextAuth v5, the Google ID token is extracted from `account.id_token` inside the `jwt` callback, NOT the `signIn` callback. Using the wrong callback or wrong field name causes a silent failure where Google login appears to succeed in the browser but the Express API is never called.

**Express API handler** (`apps/api/src/controllers/auth.controller.ts`):
```typescript
// POST /api/v1/auth/google
// 1. Receive idToken from NextAuth
// 2. Verify with Google OAuth2 client (google-auth-library)
// 3. Extract email, name, googleId from token payload
// 4. prisma.user.upsert({ where: { email }, ... })
// 5. Return JWT pair
```

---

## Encryption Design

**File:** `apps/api/src/lib/encryption.ts`

```typescript
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // bytes

// Startup validation — called in apps/api/src/index.ts before server starts
export function validateEncryptionKey(): void {
  const key = process.env.ENCRYPTION_KEY;
  if (!key || key.length !== 64 || !/^[0-9a-fA-F]+$/.test(key)) {
    throw new Error(
      'ENCRYPTION_KEY must be a 64-character hex string (32 bytes). ' +
      'Generate with: openssl rand -hex 32'
    );
  }
}

// Storage format: base64(iv):base64(authTag):base64(ciphertext)
export function encrypt(plaintext: string): string {
  const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
  const iv = crypto.randomBytes(12); // 96-bit IV for GCM
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [
    iv.toString('base64'),
    authTag.toString('base64'),
    encrypted.toString('base64'),
  ].join(':');
}

export function decrypt(stored: string): string {
  const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
  const [ivB64, authTagB64, ciphertextB64] = stored.split(':');
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(authTagB64, 'base64');
  const ciphertext = Buffer.from(ciphertextB64, 'base64');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}
```

**Startup check** in `apps/api/src/index.ts`:
```typescript
import { validateEncryptionKey } from './lib/encryption';
validateEncryptionKey(); // throws if invalid — server will not start
```

---

## R2 Storage Design

**File:** `apps/api/src/lib/storage.ts`

```typescript
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

// upload(key, buffer, contentType) → public URL
// deleteObject(key) → void
// getPresignedUploadUrl(key, contentType, expiresIn) → presigned URL
```

Avatar upload flow:
1. Receive multipart file via multer (memory storage, max 2MB)
2. Validate MIME type (image/jpeg, image/png, image/webp, image/gif)
3. Generate key: `avatars/{userId}/{uuid}.{ext}`
4. Upload to R2 via `PutObjectCommand`
5. Delete old avatar if `user.avatar` is set
6. Update `user.avatar = {R2_PUBLIC_URL}/{key}`
7. Return `{ avatarUrl }`

---

## Admin Shell Design

**File:** `apps/web/app/admin/layout.tsx`

```tsx
// Server component — reads session, checks role
// If role !== 'admin': redirect to /dashboard
// Renders: AdminSidebar + main content area
// Layout: fixed sidebar (240px) + scrollable main
```

**File:** `apps/web/components/shared/AdminSidebar.tsx`

Nav sections:
- Overview: `/admin`
- Users: `/admin/users`
- Plans: `/admin/plans`
- AI Providers: `/admin/ai-providers`
- AI Builders: `/admin/ai-builders`
- Subscriptions: `/admin/subscriptions`
- Transactions: `/admin/transactions`
- Plugins: `/admin/plugins`
- Templates: `/admin/templates`
- Languages: `/admin/languages`
- Referrals: `/admin/referrals`
- Cron Jobs: `/admin/cronjobs`
- Settings: `/admin/settings`
- Landing Editor: `/admin/landing`

---

## Impersonation Banner Design

**Component:** Rendered inside `apps/web/app/dashboard/layout.tsx`

```tsx
// Check session for impersonatedBy claim
// If present: render amber banner at top of content area (below topbar, above page content)

// Banner content:
// [UserCheck icon] "You are viewing as {name} ({email})"  [Exit impersonation button]

// "Exit impersonation" action:
// 1. POST /api/v1/admin/impersonate/exit
// 2. Receive new admin JWT
// 3. Update NextAuth session with admin token
// 4. Redirect to /admin/users
```

Reference Stitch: `admin_landing_editor_impersonation_active/`

**Gap-fix note:** `POST /api/v1/admin/impersonate/exit` is not present in DOC3. It is added in Sprint 2 as a gap-fix to complete the impersonation flow. It must be documented as a Sprint 2 addition in any API reference updates.

---

## Admin Self-Action Protection

All admin user mutation endpoints must guard against an admin acting on their own account. `req.user` is populated by `authMiddleware` and contains `{ id, email, role, status }`.

**`listUsers`** — add `where.id = { not: req.user!.id }` to the Prisma query so the logged-in admin never appears in their own user list.

**`updateUser`, `suspendUser`, `deleteUser`** — add an early return guard:
```typescript
if (userId === req.user!.id) {
  return res.status(403).json({
    error: { code: 'admin/cannot_modify_self', message: '...' }
  });
}
```

**Frontend** — read `session?.user?.id` (as number) and compare against each row's `user.id`. If they match, render a `"You"` badge instead of the `UserActionsMenu` dropdown.

---

## Suspend User — Redis Token Invalidation

When a user is suspended, all their active sessions must be invalidated immediately.

**Pattern:** Track all refresh tokens per user in a Redis Set.

When a user is suspended, all their active sessions must be invalidated immediately.

**Pattern:** Track all refresh tokens per user in a Redis Set.

```typescript
// On login / token refresh — add refresh token to user's set:
await redis.sadd(`user_tokens:${userId}`, refreshToken);
await redis.expire(`user_tokens:${userId}`, 60 * 60 * 24 * 30); // 30-day TTL

// On suspend — delete the entire set (invalidates all sessions):
await redis.del(`user_tokens:${userId}`);

// On logout / refresh rotation — remove the specific token:
await redis.srem(`user_tokens:${userId}`, oldRefreshToken);

// On refresh — check if token is still in the set (not suspended):
const isValid = await redis.sismember(`user_tokens:${userId}`, refreshToken);
if (!isValid) throw new AppError('auth/invalid_refresh_token', 401);
```

---

## Maintenance Mode Design

**Next.js middleware** (`apps/web/middleware.ts` — new file, does not exist in Sprint 1):

```typescript
// On every request:
// 1. Fetch GET /api/v1/system/status (cached, 60s TTL)
// 2. If maintenance=true AND user is not admin:
//    - Redirect to /maintenance
// 3. Admin users bypass maintenance mode entirely
```

**Maintenance page** (`apps/web/app/maintenance/page.tsx`):
- Full-page centered layout (no sidebar, no nav)
- Shows maintenance message from system status
- Stitch: `maintenance_mode/` (PRIMARY)

---

## User Profile Settings — 3-Tab Structure

**File:** `apps/web/app/dashboard/settings/page.tsx` (tab container)

The settings page renders three tabs:

| Tab | Route | Status |
|-----|-------|--------|
| Profile | `/dashboard/settings` | Active |
| AI Settings | `/dashboard/settings/ai` | Active |
| Notifications | `/dashboard/settings` (same page, tab 3) | Disabled — "Coming soon" badge |

```tsx
// Tab implementation:
// - "Profile" tab: name, locale, avatar upload/remove (Stitch: profile_settings/)
// - "AI Settings" tab: navigates to /dashboard/settings/ai (Stitch: ai_settings_updated/ PRIMARY)
// - "Notifications" tab: rendered but disabled; shows "Coming soon" badge inline
//   disabled={true} — clicking does nothing, cursor: not-allowed
```

---

## DTO Type Definitions

**File:** `apps/api/src/types/dto.ts` (extend existing file)

```typescript
// Add to existing dto.ts:

export interface AiSettingsDto {
  preferredProvider: string;
  preferredModel: string | null;
  hasOpenaiKey: boolean;
  hasAnthropicKey: boolean;
  hasGrokKey: boolean;
  hasDeepseekKey: boolean;
  hasZhipuKey: boolean;
  soundsEnabled: boolean;
  soundStyle: string;
  soundVolume: number;
}

export interface ConsentDto {
  id: string;
  type: string;
  accepted: boolean;
  acceptedAt: string | null;
  version: string;
}
```

---

**File:** `apps/web/components/admin/DataTable.tsx`

```tsx
// Generic TanStack Table wrapper
// Props: columns, data, pagination, onSearch, isLoading
// Features:
//   - Server-side pagination (page, perPage, total)
//   - Search input (debounced 300ms)
//   - Row hover actions (opacity-0 → opacity-100 on group-hover)
//   - Skeleton loading state (5 skeleton rows)
//   - Empty state slot

// Column header: text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wider
// Row height: h-14 (56px)
// Row hover: bg-[var(--bg-surface-raised)]
```

---

## Settings Page Design (Admin)

**File:** `apps/web/components/admin/SettingsTabs.tsx`

```tsx
// Layout: pill-style horizontal tab bar + grid-cols-12 two-column layout
// Left col-span-8: tab content panels (9 tabs)
// Right col-span-4: sidebar (System Health static, Quick Actions wired, API Load Distribution static)
//
// Tab bar: pill buttons (not shadcn Tabs) — active: bg-violet-600 text-white rounded-full
// AI tab has green pulse dot indicator
// Dirty tabs show amber dot indicator
//
// Each tab saves independently via PUT /api/v1/admin/settings/{group}
// Only Sprint 2 keys are included in the PUT body (SPRINT2_KEYS filter)
// Sensitive fields (smtp_pass, resend_api_key, recaptcha_secret_key): password input type
//
// Floating save bar: fixed bottom glass-panel, appears when dirtyGroups.size > 0
// "Discard" resets to initialSettings + DEFAULTS merge
// "Save Configuration" saves all dirty groups in sequence
//
// Future-sprint fields: opacity-50 cursor-not-allowed + sprint badge (Sprint 3–6 or R&D)
// Defaults: all 9 groups have fallback values for fresh installs (no blank fields)
//
// Modals:
//   - Clear Cache: UI only, CTA disabled with R&D badge
//   - Backup Database: UI only, CTA disabled with R&D badge
//   - Maintenance Mode: fully wired to PUT /api/v1/admin/settings/general { maintenance_mode: "true" }
//
// Bug fix: session?.user?.accessToken (was session?.accessToken — wrong path)
```

---

## Installer Wizard Design

**File:** `apps/web/app/install/page.tsx`

```tsx
// Client component — manages step state
// Steps: 1 (Welcome) → 2 (Database) → 3 (Admin User) → 4 (Complete)
// Step indicator: numbered circles with connecting line
// Each step: validates before allowing Next
// Step 2: tests DB connection via POST /api/v1/install/database
// Step 3: creates admin via POST /api/v1/install/admin
// Step 4: calls POST /api/v1/install/complete → redirects to /login
```

Guard: on page load, call `GET /api/v1/install/status`. If 403 (already installed), redirect to `/login`.

---

## Sprint 2 File Map

### New Files — apps/api

| File | Module |
|------|--------|
| `apps/api/src/lib/mailer.ts` | 1.2.1 |
| `apps/api/src/lib/encryption.ts` | 1.2.3 |
| `apps/api/src/lib/storage.ts` | 1.2.3 |
| `apps/api/src/routes/profile.routes.ts` | 1.2.3 |
| `apps/api/src/controllers/profile.controller.ts` | 1.2.3 |
| `apps/api/src/services/email.service.ts` | 1.2.1 |
| `apps/api/src/middleware/admin.middleware.ts` | 1.2.4 |
| `apps/api/src/routes/admin.routes.ts` | 1.2.4 |
| `apps/api/src/controllers/admin/stats.controller.ts` | 1.2.4 |
| `apps/api/src/controllers/admin/users.controller.ts` | 1.2.5 |
| `apps/api/src/services/audit.service.ts` | 1.2.5 |
| `apps/api/src/controllers/admin/settings.controller.ts` | 1.2.6 |
| `apps/api/src/routes/install.routes.ts` | 1.2.7 |
| `apps/api/src/controllers/install.controller.ts` | 1.2.7 |
| `apps/api/src/controllers/admin/landing.controller.ts` | 1.2.8 |
| `apps/api/src/services/landing.service.ts` | 1.2.8 |

### Modified Files — apps/api

| File | Change | Module |
|------|--------|--------|
| `apps/api/src/routes/auth.routes.ts` | Add verify-email, resend-verification, forgot-password, reset-password, google endpoints | 1.2.1, 1.2.2 |
| `apps/api/src/controllers/auth.controller.ts` | Add handlers for above + googleAuth | 1.2.1, 1.2.2 |
| `apps/api/src/routes/admin.routes.ts` | Add user CRUD, suspend, impersonate, credits, settings, landing endpoints (system/status is NOT in admin.routes — it's public in index.ts) | 1.2.5, 1.2.6, 1.2.8 |
| `apps/api/src/index.ts` | Mount profile.routes, admin.routes, install.routes; mount GET /api/v1/system/status as public route; call validateEncryptionKey() | 1.2.3, 1.2.4, 1.2.6, 1.2.7 |

### New Files — apps/web

| File | Module |
|------|--------|
| `apps/web/app/(auth)/forgot-password/page.tsx` | 1.2.1 |
| `apps/web/app/(auth)/reset-password/page.tsx` | 1.2.1 |
| `apps/web/app/(auth)/verify-email/page.tsx` | 1.2.1 |
| `apps/web/app/dashboard/settings/page.tsx` | 1.2.3 |
| `apps/web/app/dashboard/settings/ai/page.tsx` | 1.2.3 |
| `apps/web/app/admin/layout.tsx` | 1.2.4 |
| `apps/web/app/admin/page.tsx` | 1.2.4 |
| `apps/web/components/shared/AdminSidebar.tsx` | 1.2.4 |
| `apps/web/components/admin/DataTable.tsx` | 1.2.4 |
| `apps/web/components/admin/StatsCard.tsx` | 1.2.4 |
| `apps/web/components/ui/table.tsx` | 1.2.4 |
| `apps/web/components/ui/badge.tsx` | 1.2.4 |
| `apps/web/components/ui/skeleton.tsx` | 1.2.4 |
| `apps/web/components/ui/dropdown-menu.tsx` | 1.2.4 |
| `apps/web/app/admin/users/page.tsx` | 1.2.5 |
| `apps/web/app/admin/users/[id]/page.tsx` | 1.2.5 |
| `apps/web/components/admin/UserActionsMenu.tsx` | 1.2.5 |
| `apps/web/app/admin/settings/page.tsx` | 1.2.6 |
| `apps/web/components/admin/SettingsTabs.tsx` | 1.2.6 |
| `apps/web/app/maintenance/page.tsx` | 1.2.6 |
| `apps/web/middleware.ts` | 1.2.6 (new file — will be extended in Sprint 5 for subdomain routing) |
| `apps/web/app/install/page.tsx` | 1.2.7 |
| `apps/web/app/admin/landing/page.tsx` | 1.2.8 |
| `apps/web/components/ui/avatar.tsx` | 1.2.3 |
| `apps/web/components/ui/tabs.tsx` | 1.2.3 |
| `apps/web/components/ui/textarea.tsx` | 1.2.3 |
| `apps/web/components/ui/switch.tsx` | 1.2.3 |
| `apps/web/components/ui/select.tsx` | 1.2.3 |
| `apps/web/types/admin.ts` | 1.2.4 |

### Modified Files — apps/web

| File | Change | Module |
|------|--------|--------|
| `apps/web/lib/auth.ts` | Add Google OAuth provider | 1.2.2 |
| `apps/web/app/dashboard/layout.tsx` | Add ImpersonationBanner rendering | 1.2.5 |

### New Files — packages

| File | Module |
|------|--------|
| `packages/email-templates/package.json` | 1.2.1 |
| `packages/email-templates/src/welcome.tsx` | 1.2.1 |
