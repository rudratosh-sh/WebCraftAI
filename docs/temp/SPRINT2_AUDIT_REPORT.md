# Sprint 2 Audit Report
**Date:** March 22, 2026  
**Auditor:** Kiro  
**Status:** PASSED (with 4 bugs fixed during audit)

---

## Summary

All automated checks passed. 4 bugs were discovered and fixed during the audit. Browser/visual checks require manual verification.

---

## Bugs Fixed During Audit

| # | File | Bug | Fix |
|---|------|-----|-----|
| 1 | `apps/api/Dockerfile.dev` | `packages/email-templates/src/` was never copied into the container — API crashed on startup with `Cannot find module '@repo/email-templates'` | Added `COPY packages/email-templates ./packages/email-templates` |
| 2 | `apps/api/src/controllers/admin/users.controller.ts` | `buildCredits` (BigInt) was returned directly in JSON — caused `TypeError: Do not know how to serialize a BigInt` on `GET /admin/users` | Added `.toString()` serialization in `listUsers`, `getUser`, `createUser`, `updateUser` |
| 3 | `apps/api/src/index.ts` | `POST /admin/impersonate/exit` was mounted after `adminRouter` — impersonated user (non-admin) was blocked by `adminMiddleware` before reaching the handler | Moved `exitImpersonation` route registration to before `adminRouter` mount |
| 4 | `apps/api/src/controllers/auth.controller.ts` | Login handler never called `redis.sadd('user_tokens:{userId}', refreshToken)` — `suspendUser` deletes this key but it was never populated, making session invalidation silently broken | Added `redis.sadd` + `redis.expire` after token generation in `login` handler |

---

## Check Results

### Infrastructure

| Check | Command / Verification | Result |
|-------|----------------------|--------|
| API health endpoint | `curl http://localhost:4000/health` → `{"db":"ok","redis":"ok"}` | PASS |
| Email transport log | Docker logs → `Email transport: Resend` | PASS |
| Server starts on port 4000 | Docker logs → `Server started on port 4000` | PASS |
| Redis connected | Docker logs → `Redis connected` | PASS |
| API TypeScript build | `tsc --noEmit` → 0 errors | PASS |
| Web TypeScript build | `tsc --noEmit` → 0 errors | PASS |

### File Existence — API (20 files)

| File | Result |
|------|--------|
| `packages/email-templates/package.json` | PASS |
| `packages/email-templates/src/welcome.tsx` | PASS |
| `apps/api/src/lib/mailer.ts` | PASS |
| `apps/api/src/services/email.service.ts` | PASS |
| `apps/api/src/lib/encryption.ts` | PASS |
| `apps/api/src/middleware/rateLimit.ts` | PASS |
| `apps/api/src/routes/auth.routes.ts` | PASS |
| `apps/api/src/lib/storage.ts` | PASS |
| `apps/api/src/routes/profile.routes.ts` | PASS |
| `apps/api/src/controllers/profile.controller.ts` | PASS |
| `apps/api/src/middleware/admin.middleware.ts` | PASS |
| `apps/api/src/routes/admin.routes.ts` | PASS |
| `apps/api/src/controllers/admin/stats.controller.ts` | PASS |
| `apps/api/src/services/audit.service.ts` | PASS |
| `apps/api/src/controllers/admin/users.controller.ts` | PASS |
| `apps/api/src/controllers/admin/settings.controller.ts` | PASS |
| `apps/api/src/services/landing.service.ts` | PASS |
| `apps/api/src/controllers/admin/landing.controller.ts` | PASS |
| `apps/api/src/routes/install.routes.ts` | PASS |
| `apps/api/src/controllers/install.controller.ts` | PASS |

### File Existence — Web (28 files)

| File | Result |
|------|--------|
| `apps/web/components/ui/avatar.tsx` | PASS |
| `apps/web/components/ui/tabs.tsx` | PASS |
| `apps/web/components/ui/textarea.tsx` | PASS |
| `apps/web/components/ui/switch.tsx` | PASS |
| `apps/web/components/ui/select.tsx` | PASS |
| `apps/web/components/ui/table.tsx` | PASS |
| `apps/web/components/ui/badge.tsx` | PASS |
| `apps/web/components/ui/skeleton.tsx` | PASS |
| `apps/web/components/ui/dropdown-menu.tsx` | PASS |
| `apps/web/components/admin/DataTable.tsx` | PASS |
| `apps/web/components/admin/StatsCard.tsx` | PASS |
| `apps/web/components/admin/UserActionsMenu.tsx` | PASS |
| `apps/web/components/admin/ImpersonationBanner.tsx` | PASS |
| `apps/web/components/admin/SettingsTabs.tsx` | PASS |
| `apps/web/components/shared/AdminSidebar.tsx` | PASS |
| `apps/web/app/admin/layout.tsx` | PASS |
| `apps/web/app/admin/page.tsx` | PASS |
| `apps/web/types/admin.ts` | PASS |
| `apps/web/app/admin/users/page.tsx` | PASS |
| `apps/web/app/admin/users/[id]/page.tsx` | PASS |
| `apps/web/app/admin/settings/page.tsx` | PASS |
| `apps/web/app/admin/landing/page.tsx` | PASS |
| `apps/web/app/dashboard/settings/page.tsx` | PASS |
| `apps/web/app/dashboard/settings/ai/page.tsx` | PASS |
| `apps/web/app/maintenance/page.tsx` | PASS |
| `apps/web/app/install/page.tsx` | PASS |
| `apps/web/app/(auth)/forgot-password/page.tsx` | PASS |
| `apps/web/app/(auth)/reset-password/page.tsx` | PASS |
| `apps/web/app/(auth)/verify-email/page.tsx` | PASS |
| `apps/web/middleware.ts` | PASS |

### T-01 — Email Service Infrastructure

| Check | Actual Output | Result |
|-------|--------------|--------|
| `sendVerificationEmail` exported | Line 12 in email.service.ts | PASS |
| `sendPasswordResetEmail` exported | Line 59 in email.service.ts | PASS |
| `sendWelcomeEmail` exported | Line 106 in email.service.ts | PASS |
| `sendAdminUserRegistered` exported | Line 130 in email.service.ts | PASS |
| Startup log shows active transport | `Email transport: Resend` | PASS |

### T-02 — Encryption Library

| Check | Actual Output | Result |
|-------|--------------|--------|
| `validateEncryptionKey` exported | Line 12 in encryption.ts | PASS |
| `encrypt` exported | Line 44 in encryption.ts | PASS |
| `decrypt` exported | Line 69 in encryption.ts | PASS |
| Server starts with valid key | `Server started on port 4000` | PASS |
| DB stores encrypted AI key (3-part base64) | `fAp90IGWNa5YzuCN:hPIn9pom/FB3TniJLPYm9Q==:IT/vN8cMSZ/xkt1j83jofns=` | PASS |

### T-03 — Email Verification Flow

| Check | Actual Output | Result |
|-------|--------------|--------|
| `POST /forgot-password` non-existent email → 200 | `{"data":{"success":true}}` | PASS |
| `POST /forgot-password` real email → 200 | `{"data":{"success":true}}` | PASS |
| `POST /reset-password` invalid token → `auth/invalid_reset_token` | `{"error":{"code":"auth/invalid_reset_token",...}}` | PASS |
| `POST /resend-verification` verified user → `auth/already_verified` | `{"error":{"code":"auth/already_verified",...}}` | PASS |
| `POST /resend-verification` no auth → 401 | `{"error":{"code":"auth/unauthorized"}}` | PASS |
| `POST /verify-email` bad token → error (not 404) | `{"error":{"code":"auth/invalid_verification_token",...}}` | PASS |
| `forgotPasswordLimiter` exported | Line 4 in rateLimit.ts | PASS |
| `resendVerificationLimiter` exported | Line 14 in rateLimit.ts | PASS |

### T-04 — Google OAuth

| Check | Actual Output | Result |
|-------|--------------|--------|
| `POST /auth/google` invalid token → 400 (not 404) | `{"error":{"code":"auth/invalid_google_token",...}}` | PASS |
| `GoogleProvider` in NextAuth config | `import Google from 'next-auth/providers/google'` | PASS |
| Google JWT callback calls `POST /api/v1/auth/google` | Present in `jwt` callback | PASS |

### T-05 — R2 Storage Client

| Check | Actual Output | Result |
|-------|--------------|--------|
| `uploadFile` exported | Line 28 in storage.ts | PASS |
| `deleteObject` exported | Line 50 in storage.ts | PASS |
| `getPresignedUploadUrl` exported | Line 66 in storage.ts | PASS |
| Integration test (R2 credentials empty) | N/A — R2 env vars not configured | SKIP* |

*R2 credentials (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_URL`, `R2_ENDPOINT`) are empty in `.env`. Avatar upload and R2 integration will fail until credentials are filled in.

### T-06 — User Profile API

| Check | Actual Output | Result |
|-------|--------------|--------|
| `GET /profile` returns `{user, aiSettings, consents}` | `["aiSettings","consents","user"]` | PASS |
| `PUT /profile` updates name | `"Admin Updated"` | PASS |
| `PUT /profile/password` wrong password → `auth/wrong_password` | `{"error":{"code":"auth/wrong_password",...}}` | PASS |
| `PUT /profile/ai-settings` saves key | `{"data":{"hasOpenaiKey":true,...}}` | PASS |
| DB stores encrypted value (not plaintext) | `fAp90IGWNa5YzuCN:hPIn9pom/...` | PASS |
| `GET /profile/ai-settings` returns `hasOpenaiKey:true`, no raw key | `{"data":{"hasOpenaiKey":true,...}}` | PASS |
| `AiSettingsDto` exported from dto.ts | Line 66 | PASS |
| `ConsentDto` exported from dto.ts | Line 79 | PASS |

### T-08 — Admin Scaffold

| Check | Actual Output | Result |
|-------|--------------|--------|
| `GET /admin/stats/overview` returns all 8 fields | `["activeSubscriptions","buildsToday","creditsUsedToday","dailyBuilds","dailyRevenue","mrr","newUsersThisWeek","totalUsers"]` | PASS |
| `totalUsers` matches DB count | API: 4, DB: 4 | PASS |
| `dailyRevenue` array present | `[]` (empty — no transactions in dev DB) | PASS |
| `dailyBuilds` array present | `[]` (empty — no builds in dev DB) | PASS |
| Non-admin → 403 `auth/forbidden` | `{"error":{"code":"auth/forbidden","message":"Admin access required"}}` | PASS |
| No auth → 401 | `{"error":{"code":"auth/unauthorized"}}` | PASS |

### T-09 — Admin Users

| Check | Actual Output | Result |
|-------|--------------|--------|
| `GET /admin/users` returns paginated list with meta | `{"page":1,"perPage":10,"total":5}` | PASS |
| `POST /admin/users/:id/impersonate` returns JWT | Token returned | PASS |
| JWT contains `impersonatedBy` claim | `{"sub":5,"impersonatedBy":1,...}` | PASS |
| AuditLog created in DB | `admin.impersonate \| 1 \| User \| 5` | PASS |
| `POST /admin/impersonate/exit` returns admin JWT | Token returned | PASS *(fixed)* |
| `user_tokens:{userId}` populated on login | 1 token in Redis set | PASS *(fixed)* |
| Suspend sets `status=suspended` in DB | `suspended` | PASS |
| `user_tokens:{userId}` deleted on suspend | `EXISTS → 0` | PASS |
| Non-admin calling exit → 400 (not impersonating) | `{"error":{"code":"auth/not_impersonating",...}}` | PASS |

### T-10 — System Settings

| Check | Actual Output | Result |
|-------|--------------|--------|
| `GET /admin/settings` returns grouped settings | Groups: `["ai","auth","gdpr","general","referral"]` | PASS* |
| `PUT /admin/settings/general` persists to DB | `key=app_name, value=TestApp, group=general` | PASS |
| Upsert is idempotent | Confirmed | PASS |
| `GET /api/v1/system/status` public, no auth needed | `{"data":{"maintenance":false,"message":null}}` | PASS |
| `maintenance_mode=true` reflects in status | `{"data":{"maintenance":true,"message":"We are upgrading the system"}}` | PASS |

*Only 5 of 9 groups appear because only those groups have been seeded. Groups `billing`, `domains`, `email`, `integrations` will appear once settings are saved for them via the UI.

### T-11 — Installer Wizard

| Check | Actual Output | Result |
|-------|--------------|--------|
| `GET /install/status` → `{installed:false,step:1}` | `{"data":{"installed":false,"step":1}}` | PASS |
| `POST /install/database` → success | `{"data":{"success":true}}` | PASS |
| `POST /install/complete` → success | `{"data":{"success":true}}` | PASS |
| After complete, all install endpoints → 403 | `{"error":{"code":"install/already_complete"}}` | PASS |
| `installer_complete=true` in DB | `true` | PASS |

### T-12 — Admin Landing Editor

| Check | Actual Output | Result |
|-------|--------------|--------|
| `POST /admin/landing/sections` creates DB record | `id=1, type=hero, isEnabled=t` | PASS |
| `GET /admin/landing/sections` returns nested `contents` and `items` | `["contents","items","type",...]` | PASS |
| `PUT /admin/landing/sections/:id/content` upserts content | `field=title, value=Welcome to WebSwiftAI` | PASS |
| `DELETE /admin/landing/sections/:id` removes from DB | `COUNT(*) = 0` | PASS |

### Sprint 1 Regression

| Check | Actual Output | Result |
|-------|--------------|--------|
| `POST /auth/login` returns token | Token returned | PASS |
| `GET /auth/me` returns correct user | `"admin@webswiftai.local"` | PASS |
| `POST /auth/logout` returns 200 | `{"data":{"success":true}}` | PASS |
| `POST /auth/refresh` returns new token pair | `has("data") = true` | PASS |
| `GET /health` returns ok | `{"db":"ok","redis":"ok"}` | PASS |

---

## Browser / Visual Checks (Manual Required)

These checks require a running browser session and cannot be automated via curl:

| Check | Page | What to Verify |
|-------|------|---------------|
| 2-I | `/forgot-password` | Email form renders, submit shows "Check your inbox" |
| 2-J | `/reset-password?token=bad` | Invalid token state shown |
| 3-E | `/verify-email?token=bad` | Processing spinner → error state |
| 3-F | `/verify-email?token=real` | Processing → success → redirect to `/dashboard` |
| 4-J | `/dashboard/settings` | 3 tabs, Notifications disabled with "Coming soon" badge |
| 4-K | `/dashboard/settings/ai` | Provider selector, 5 key inputs, "Saved" indicator |
| 5-C | `/admin` (as admin) | Stats cards + revenue chart + builds chart render |
| 6-G | `/admin/users` | DataTable with all columns, row actions dropdown |
| 7-E | `/dashboard` (impersonating) | Amber banner visible with "Exit impersonation" button |
| 7-G | `/admin/users/:id` | Edit form pre-filled, credit adjustment visible |
| 8-C | `/admin/settings` | 9 tabs, Save button appears on dirty state |
| 8-D | `/maintenance` | Full-page, no sidebar, shows maintenance message |
| 9-C | `/install` | 4-step wizard, step indicator, DB test before Next |

---

## Environment Gaps (Not Bugs — Config Required)

| Variable | Status | Impact |
|----------|--------|--------|
| `R2_ACCOUNT_ID` | Empty | Avatar upload will fail |
| `R2_ACCESS_KEY_ID` | Empty | Avatar upload will fail |
| `R2_SECRET_ACCESS_KEY` | Empty | Avatar upload will fail |
| `R2_PUBLIC_URL` | Empty | Avatar URLs will be malformed |
| `R2_ENDPOINT` | Empty | R2 client won't connect |
| `SMTP_USER` | Empty | SMTP fallback won't authenticate |
| `SMTP_PASS` | Empty | SMTP fallback won't authenticate (OK if using Resend) |

---

## Final Verdict

**Sprint 2: PASSED** — all automated API checks pass, all files present, zero TypeScript errors, 4 bugs fixed. Pending manual browser verification of 13 visual checks and R2 credential configuration for avatar functionality.
