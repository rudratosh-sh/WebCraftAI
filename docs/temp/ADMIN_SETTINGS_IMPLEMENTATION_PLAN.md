# Admin Settings Page — Implementation Plan

## Overview

Deep-dive analysis of `/admin/settings` against:
- 12 Stitch files: base page + 9 tab designs + 3 modal designs
- Sprint 2 requirements (Module 1.2.6)
- API: `settings.controller.ts` + `GET /api/v1/admin/settings` + `PUT /api/v1/admin/settings/:group`
- Database: `SystemSetting` model (`id`, `key`, `value`, `group`, `isPublic`, `createdAt`, `updatedAt`)
- Current code: `SettingsTabs.tsx` (skeleton) + `admin/settings/page.tsx` (client component)

---

## 1. Architecture

### API (exists, working)
- `GET /api/v1/admin/settings` — returns all settings grouped: `{ general: {...}, email: {...}, ... }`
- `PUT /api/v1/admin/settings/:group` — upserts all key-value pairs for a group
- `GET /api/v1/system/status` — public, returns `{ maintenance: boolean, message: string | null }`
- NO endpoint for Clear Cache → needs `POST /api/v1/admin/system/clear-cache` (R&D)
- NO endpoint for Backup Database → needs `POST /api/v1/admin/system/backup` (R&D)
- Maintenance Mode toggle → reuses `PUT /api/v1/admin/settings/general` ✅

### Database
- `SystemSetting` is a flat key-value store with `group` field
- No schema changes needed for any Sprint 2 settings keys
- All Sprint 2 keys fit the existing model

### Current `SettingsTabs.tsx` — Problems
1. `session?.accessToken` — WRONG path, should be `session?.user?.accessToken`
2. Tab bar uses `grid-cols-9` — cramped, doesn't match stitch pill-style tabs
3. Dynamic key-value rendering — no real UI, no sections, no labels, no descriptions
4. No right sidebar (System Health, Quick Actions, API Load Distribution)
5. No floating save bar — just an inline button per tab
6. No default/fallback values if DB is empty (fresh install shows blank fields)
7. No loading skeleton state
8. No per-tab dirty state visual indicator

### Current `admin/settings/page.tsx` — Problems
1. Uses `(session as any)?.accessToken` — same wrong path bug
2. Is a client component — should be fine but fetches on client only

---

## 2. Stitch Design Analysis — Tab by Tab

### Important Note on Stitch Structure
The 11 individual tab/modal stitch files each show a FULL PAGE with their own sidebar navigation
(Email, AI Settings, Billing, Auth, Domains, GDPR, Referral, Integrations). This is the designer's
way of showing each tab's content in isolation. In our implementation, these are NOT separate pages —
they are tab panels within a single page. The base `admin_settings/code.html` shows the correct
unified layout with pill-style tab bar + 2-column layout (8-col form + 4-col sidebar).

---

### Base Page (`admin_settings/code.html`)

Layout: `grid-cols-12` — left `col-span-8` is the main tab content, right `col-span-4` is sidebar.

Tab bar: Pill-style horizontal scroll buttons (NOT shadcn Tabs component):
```
[General] [Email] [AI ●] [Billing] [Auth] [Domains] [GDPR] [Referral] [Integrations]
```
Active tab: `bg-primary text-white rounded-full`
Inactive tab: `bg-white text-slate-600 rounded-full`
AI tab has a green pulse dot indicator.

Right sidebar — 3 cards:
1. System Health — `bg-primary` card, shows "99.9%" uptime
2. Quick Actions — Clear Cache button, Backup Database button, Maintenance Mode button (rose)
3. API Load Distribution — gradient bar, tokens/sec + latency stats

Floating save bar (fixed bottom): amber pulse dot + "You have unsaved changes" + Discard + Save Configuration

General tab content (shown in base page):
- Card 1 "Platform Identity": App Name, Support Email, Base URL (with https:// prefix)
- Card 2 "AI Engine Orchestration": Default Model Provider (select), Temperature (range slider), Stream Responses (toggle)

NOTE: The base page shows General tab content that MIXES general settings with AI settings.
This is a design inconsistency — the AI tab stitch has its own dedicated AI content.
Resolution: General tab = Platform Identity only (app_name, app_url, support_email, app_description, timezone, maintenance_mode, maintenance_message). The AI Engine card in the base page belongs to the AI tab.

---

### Tab 1 — General (from base page `admin_settings/code.html`)

Sections:
- "Platform Identity" card: App Name, Support Email, Base URL
- Maintenance Mode toggle (from Sprint 2 requirements — not explicitly shown in base stitch but required)
- Maintenance Message textarea (shown when maintenance_mode is on)
- Timezone select (from Sprint 2 requirements)
- App Description textarea (from Sprint 2 requirements)

Sprint 2 keys: `app_name`, `app_url`, `support_email`, `app_description`, `timezone`, `maintenance_mode`, `maintenance_message`
All keys covered. ✅

---

### Tab 2 — Email (`admin_settings_email_tab/code.html`)

Layout: 2-column grid
- Left card "Email Provider": Provider selector (Resend vs SMTP toggle buttons), API Key (password input)
- Right card "Sender Identity": From Name, From Email, Reply-To Address
- Full-width card "Email Verification Mode": toggle

Additional UI elements:
- "Test Email" button in header (top right, next to Save Changes)
- Status bar at bottom: "Mail System: Active" + "Last successful sync: 2 mins ago" + "View Delivery Logs" link

Sprint 2 keys: `from_name`, `from_email`, `smtp_host`, `smtp_port`, `smtp_user`, `smtp_pass`, `resend_api_key`
All keys covered. ✅

Extra in stitch NOT in Sprint 2:
- Reply-To Address field — not a Sprint 2 key. Show disabled with "Sprint 3" badge.
- "Test Email" button — no API endpoint. Show disabled with "R&D" badge.
- "View Delivery Logs" link — no endpoint. Show disabled.
- Email Verification Mode toggle — this is actually `email_verification_required` from the AUTH group, not email group. Do NOT save to email group.

---

### Tab 3 — AI (`admin_settings_ai_tab/code.html`)

Layout: `grid-cols-12` bento
- Left `col-span-8` "Provider Orchestration" card: Default AI Provider (select), Model Selection (select), Max Build Iterations (range slider with label showing "12 cycles")
- Right `col-span-4` "Security & Usage" card: User API Keys toggle, Prompt Detection toggle, Context Caching toggle
- Bottom full-width "Infrastructure Health" card: donut chart (70% quota), latency info, active models count

Sprint 2 keys: `default_ai_provider`, `max_iterations`, `enable_user_ai_keys`
All keys covered. ✅

Extra in stitch NOT in Sprint 2:
- Model Selection (second select) — not a Sprint 2 key. Show disabled with "Sprint 3" badge.
- Prompt Detection toggle — not a Sprint 2 key. Show disabled.
- Context Caching toggle — not a Sprint 2 key. Show disabled.
- Infrastructure Health card (donut chart, quota %) — R&D, no API. Show static placeholder.

Note: Individual provider API keys (openai_api_key, anthropic_api_key, gemini_api_key) are NOT shown
in this tab stitch — they belong to the `admin_ai_providers` page (Sprint 3). Do NOT add them here.

---

### Tab 4 — Billing (`admin_settings_billing_tab/code.html`)

Layout: 3-column section layout (1-col description + 2-col form)
- Section "General Commerce": Currency (select), Free Trial Days (number input)
- Section "Compliance": Global Tax Rate (% input), Invoice Prefix (text input)
- Section "Billing Cycles": Yearly Billing toggle, Auto-Renew Subscriptions toggle

Sprint 2 keys: `currency`, `tax_rate`, `invoice_prefix`, `bank_details`
Keys covered: `currency` ✅, `tax_rate` ✅, `invoice_prefix` ✅
Missing from stitch: `bank_details` — not shown in stitch. Add as a textarea in the form.

Extra in stitch NOT in Sprint 2:
- Free Trial Days — not a Sprint 2 key. Show disabled with "Sprint 3" badge.
- Yearly Billing toggle — not a Sprint 2 key. Show disabled with "Sprint 3" badge.
- Auto-Renew Subscriptions toggle — not a Sprint 2 key. Show disabled with "Sprint 3" badge.
- Stripe keys (not shown in this stitch but mentioned in previous analysis) — Sprint 3.

---

### Tab 5 — Auth (`admin_settings_auth_tab/code.html`)

Layout: `grid-cols-12` bento
- Left `col-span-8` "Google OAuth Provider" card: Client ID (text input), Client Secret (password input), ENABLED badge
- Right `col-span-4` "Access Rules" card: Email Verification toggle, Magic Link Auth toggle, New Registrations toggle
- Left `col-span-5` "Session Duration" card: Idle Timeout (range slider, 24h), Absolute Expiration (7D/30D/90D buttons)
- Right `col-span-7` "Multi-Factor Authentication" card: TOTP App + Security Keys configure buttons

Sprint 2 keys: `registration_enabled`, `email_verification_required`, `google_oauth_enabled`
Keys covered: `registration_enabled` (= "New Registrations" toggle) ✅, `email_verification_required` (= "Email Verification" toggle) ✅, `google_oauth_enabled` (= Google OAuth card enabled badge) ✅

Extra in stitch NOT in Sprint 2:
- Google Client ID / Client Secret inputs — currently in `.env`, not in DB settings. Sprint 4. Show disabled with "Sprint 4" badge.
- Magic Link Auth toggle — not a Sprint 2 key. Show disabled.
- Session Duration (Idle Timeout, Absolute Expiration) — not Sprint 2 keys. Show disabled with "Sprint 5" badge.
- MFA (TOTP, Security Keys) — not Sprint 2. Show disabled with "Sprint 5" badge.

Footer warning: "Changes to OAuth will log out current users" — keep this warning text.

---

### Tab 6 — Domains (`admin_settings_domains_tab/code.html`)

Layout: `grid-cols-12`
- Left `col-span-7`:
  - "Primary Domain Configuration" card: Root Domain (text input with verified badge), Static Server IP (text input), Protocol (select HTTPS/HTTP)
  - "Routing Rules" card: Wildcard Subdomains toggle, Strict WWW Redirect toggle
- Right `col-span-5`:
  - "SSL Security" card (dark bg): Active Certificate info, Auto-Provisioning toggle, Force Certificate Renewal button
  - "Custom Domains" card: list of custom domains with add/delete

Sprint 2 keys: `primary_domain`, `enable_subdomains`, `enable_custom_domains`
Keys covered: `primary_domain` (= Root Domain) ✅, `enable_subdomains` (= Wildcard Subdomains toggle) ✅, `enable_custom_domains` (= Custom Domains card) ✅

Extra in stitch NOT in Sprint 2:
- Static Server IP — not a Sprint 2 key. Show disabled.
- Protocol select — not a Sprint 2 key. Show disabled.
- Strict WWW Redirect toggle — not a Sprint 2 key. Show disabled.
- SSL Security card (certificate info, auto-provisioning, force renewal) — Sprint 5. Show static placeholder.
- Custom Domains list (add/delete individual domains) — Sprint 5. Show disabled with "Sprint 5" badge.

---

### Tab 7 — GDPR (`admin_settings_gdpr_tab/code.html`)

Layout: `grid-cols-12`
- Left `col-span-7`:
  - "Cookie Consent Management" card: Enable Consent Banner toggle, Banner Message Content (textarea), Privacy Policy URL (text input)
  - "Data Retention & Pruning" card: Log Retention (select), Inactivity Deletion (select), Manual Data Pruning button
- Right `col-span-5`:
  - Live Banner Preview card (dark bg)
  - "Granular Consents" card: Necessary Cookies (always on), Analytical Data toggle, Marketing & Tracking toggle
  - Summary stats card: Active Consents count, Opt-in Rate

Sprint 2 keys: `cookie_consent_enabled`, `data_retention_days`, `deletion_grace_days`
Keys covered: `cookie_consent_enabled` (= Enable Consent Banner toggle) ✅, `data_retention_days` (= Log Retention select) ✅, `deletion_grace_days` (= Inactivity Deletion select) ✅

Extra in stitch NOT in Sprint 2:
- Banner Message Content textarea — not a Sprint 2 key. Show disabled with "Sprint 6" badge.
- Privacy Policy URL — not a Sprint 2 key. Show disabled with "Sprint 6" badge.
- Manual Data Pruning button — no API endpoint. R&D.
- Granular Consents (Analytical, Marketing toggles) — Sprint 6. Show disabled.
- Active Consents / Opt-in Rate stats — no API. Show static placeholder.

---

### Tab 8 — Referral (`admin_settings_referral_tab/code.html`)

Layout: `grid-cols-12`
- Top banner: Program Status toggle (referral_enabled)
- Left `col-span-7` "Reward Structure" card: Commission Logic (Percentage vs Fixed radio), Default Rate (number input with %), Bonus Multiplier (number input), recurring commissions checkbox
- Right `col-span-5` "Tracking & Logistics" card: Cookie Lifetime (range slider, 60 days), Minimum Payout Threshold ($ input), Auto-Approval toggle, Email Notifications toggle, Custom Referral Slugs toggle
- Bottom summary: Active Affiliates, Total Payouts, Conv. Rate stats

Sprint 2 keys: `referral_enabled`, `signup_bonus_amount`, `commission_rate`
Keys covered: `referral_enabled` (= Program Status toggle) ✅, `commission_rate` (= Default Rate) ✅
Missing from stitch: `signup_bonus_amount` — not explicitly shown. Map to a "Signup Bonus" field.

Extra in stitch NOT in Sprint 2:
- Commission Logic radio (Percentage vs Fixed) — not a Sprint 2 key. Show disabled.
- Bonus Multiplier — not a Sprint 2 key. Show disabled.
- Recurring commissions checkbox — not a Sprint 2 key. Show disabled.
- Cookie Lifetime slider — not a Sprint 2 key. Show disabled with "Sprint 6" badge.
- Minimum Payout Threshold — not a Sprint 2 key. Show disabled with "Sprint 6" badge.
- Auto-Approval, Email Notifications, Custom Referral Slugs toggles — Sprint 6. Show disabled.
- Active Affiliates / Total Payouts / Conv. Rate stats — no API. Show static placeholder.

---

### Tab 9 — Integrations (`admin_settings_integrations_tab/code.html`)

Layout: `grid-cols-12`
- Left `col-span-8` "Analytics & Monitoring" card: Google Analytics G-ID (text input), Sentry DSN Endpoint (text input), Crisp Website ID (text input)
- Right `col-span-4`:
  - "Service Health" card: GA status, Sentry status, Crisp Chat status
  - "Need Custom Webhooks?" card (violet bg)
  - "API Latency" bar chart

Sprint 2 keys: `recaptcha_site_key`, `recaptcha_secret_key`, `ga_measurement_id`
Keys covered: `ga_measurement_id` (= Google Analytics G-ID) ✅
Missing from stitch: `recaptcha_site_key`, `recaptcha_secret_key` — NOT shown in stitch. Add as fields.

Extra in stitch NOT in Sprint 2:
- Sentry DSN Endpoint — not a Sprint 2 key. Show disabled with "Sprint 6" badge.
- Crisp Website ID — not a Sprint 2 key. Show disabled with "Sprint 6" badge.
- Service Health card (live status indicators) — no API. Show static placeholder.
- API Latency chart — no API. Show static placeholder.

---

### Modal 1 — Clear Cache (`admin_settings_clear_cache_modal/code.html`)

Design: Centered modal with backdrop blur.
- Warning icon (rose)
- Title: "Clear system cache?"
- Body: "This action will invalidate all stored API responses and temporary files. Users may experience slower load times until the cache is rebuilt."
- CTA: "Clear Cache" (rose/destructive)
- Cancel button

API: NO endpoint exists. Not in any sprint plan.
Status: R&D — needs `POST /api/v1/admin/system/clear-cache`
Implementation: Show modal UI but "Clear Cache" button is disabled with tooltip "Not implemented — R&D"

---

### Modal 2 — Backup Database (`admin_settings_backup_database_popup/code.html`)

Design: Centered modal with backdrop blur.
- Backup icon (violet)
- Title: "Backup Database"
- Options: "Include System Logs" checkbox, "Compress Database Archive" checkbox
- Warning: "Estimated completion time: 4-6 minutes"
- CTA: "Start Backup Now" (primary)
- Cancel button

API: NO endpoint exists. Not in any sprint plan.
Status: R&D — needs `POST /api/v1/admin/system/backup`
Implementation: Show modal UI but "Start Backup Now" button is disabled with tooltip "Not implemented — R&D"

---

### Modal 3 — Maintenance Mode (`admin_settings_maintenance_mode_modal/code.html`)

Design: Centered modal with backdrop blur.
- Warning icon (rose)
- Title: "Enable Maintenance Mode?"
- Body: "Activating this will take the platform offline. All active users will be logged out and see a maintenance page. API requests will return a 503 error."
- CTA: "Enable Maintenance" (rose)
- Cancel button

API: Reuses `PUT /api/v1/admin/settings/general` with `{ maintenance_mode: "true" }` ✅
Implementation: Fully functional. Triggered by "Maintenance Mode" button in Quick Actions sidebar.

---

## 3. What's Missing from Stitch (not covered in any design)

1. Empty/fresh install state — what do fields look like when no settings exist in DB yet?
2. Field validation errors — what does an invalid email or URL look like?
3. Loading skeleton — while settings are being fetched
4. Toast positioning — stitch doesn't show where success/error toasts appear
5. Per-tab dirty state — stitch shows floating bar but doesn't show which tab has changes
6. `bank_details` field (Billing tab) — not shown in stitch but required by Sprint 2
7. `recaptcha_site_key` and `recaptcha_secret_key` fields (Integrations tab) — not shown in stitch
8. `signup_bonus_amount` field (Referral tab) — not shown in stitch

---

## 4. What's Extra in Stitch (not in Sprint 2 plan)

| Component | Sprint | Action |
|---|---|---|
| System Health card (uptime %, response time) | Not planned | Static placeholder |
| API Load Distribution chart | Not planned | Static placeholder |
| Clear Cache button + modal | Not planned | Show modal, CTA disabled (R&D) |
| Backup Database button + modal | Not planned | Show modal, CTA disabled (R&D) |
| Send Test Email button (Email tab) | Not planned | Disabled with R&D badge |
| View Delivery Logs link (Email tab) | Not planned | Disabled |
| Reply-To Address (Email tab) | Sprint 3 | Disabled with Sprint 3 badge |
| Free Trial Days (Billing tab) | Sprint 3 | Disabled with Sprint 3 badge |
| Yearly Billing toggle (Billing tab) | Sprint 3 | Disabled with Sprint 3 badge |
| Auto-Renew toggle (Billing tab) | Sprint 3 | Disabled with Sprint 3 badge |
| Google Client ID/Secret (Auth tab) | Sprint 4 | Disabled with Sprint 4 badge |
| Magic Link Auth toggle (Auth tab) | Sprint 5 | Disabled with Sprint 5 badge |
| Session Duration (Auth tab) | Sprint 5 | Disabled with Sprint 5 badge |
| MFA section (Auth tab) | Sprint 5 | Disabled with Sprint 5 badge |
| Static Server IP (Domains tab) | Sprint 5 | Disabled with Sprint 5 badge |
| SSL Security card (Domains tab) | Sprint 5 | Static placeholder |
| Custom Domains list (Domains tab) | Sprint 5 | Disabled with Sprint 5 badge |
| Banner Message Content (GDPR tab) | Sprint 6 | Disabled with Sprint 6 badge |
| Privacy Policy URL (GDPR tab) | Sprint 6 | Disabled with Sprint 6 badge |
| Granular Consents (GDPR tab) | Sprint 6 | Disabled with Sprint 6 badge |
| Cookie Lifetime slider (Referral tab) | Sprint 6 | Disabled with Sprint 6 badge |
| Minimum Payout Threshold (Referral tab) | Sprint 6 | Disabled with Sprint 6 badge |
| Sentry DSN (Integrations tab) | Sprint 6 | Disabled with Sprint 6 badge |
| Crisp Website ID (Integrations tab) | Sprint 6 | Disabled with Sprint 6 badge |
| Model Selection (AI tab) | Sprint 3 | Disabled with Sprint 3 badge |
| Prompt Detection toggle (AI tab) | Sprint 3 | Disabled with Sprint 3 badge |
| Context Caching toggle (AI tab) | Sprint 3 | Disabled with Sprint 3 badge |

---

## 5. What's in Sprint 2 but NOT in Stitch

| Key | Group | Status |
|---|---|---|
| `bank_details` | billing | Not shown in stitch — add as textarea |
| `recaptcha_site_key` | integrations | Not shown in stitch — add as text input |
| `recaptcha_secret_key` | integrations | Not shown in stitch — add as password input |
| `signup_bonus_amount` | referral | Not shown in stitch — add as number input |
| `app_description` | general | Not shown in base stitch — add as textarea |
| `timezone` | general | Not shown in base stitch — add as select |
| `maintenance_mode` | general | Not shown in base stitch — add as toggle |
| `maintenance_message` | general | Not shown in base stitch — add as textarea |
| `smtp_host` | email | Not shown in stitch (only Resend shown) — add in SMTP section |
| `smtp_port` | email | Not shown in stitch — add in SMTP section |
| `smtp_user` | email | Not shown in stitch — add in SMTP section |
| `smtp_pass` | email | Not shown in stitch — add in SMTP section |

---

## 6. Current Code Issues to Fix

| # | File | Issue | Fix |
|---|---|---|---|
| 1 | `SettingsTabs.tsx` | `session?.accessToken` wrong path | Change to `session?.user?.accessToken` |
| 2 | `admin/settings/page.tsx` | `(session as any)?.accessToken` wrong path | Change to `(session as any)?.user?.accessToken` |
| 3 | `SettingsTabs.tsx` | `grid-cols-9` tab bar — cramped, wrong style | Replace with pill-style horizontal scroll buttons matching stitch |
| 4 | `SettingsTabs.tsx` | Dynamic key-value rendering — no real UI | Replace each tab with proper field layout per stitch |
| 5 | `SettingsTabs.tsx` | No right sidebar | Add 4-col sidebar with System Health (static), Quick Actions (wired), API Load Distribution (static) |
| 6 | `SettingsTabs.tsx` | No floating save bar | Add fixed bottom glass-panel bar that appears when any tab has unsaved changes |
| 7 | `SettingsTabs.tsx` | No default/fallback values | Add defaults for all keys so fields aren't empty on fresh install |
| 8 | `SettingsTabs.tsx` | No loading state | Add skeleton loader while settings fetch |
| 9 | `SettingsTabs.tsx` | No modals | Add Clear Cache modal, Backup Database modal, Maintenance Mode modal |
| 10 | `SettingsTabs.tsx` | No 2-column layout | Wrap in `grid-cols-12` with `col-span-8` content + `col-span-4` sidebar |

---

## 7. Implementation Plan

### Files to modify
1. `apps/web/app/admin/settings/page.tsx` — fix accessToken path, add loading skeleton
2. `apps/web/components/admin/SettingsTabs.tsx` — full rewrite

### Component structure for SettingsTabs.tsx
```
SettingsTabs (main component)
├── Pill tab bar (horizontal scroll)
├── grid-cols-12 layout
│   ├── col-span-8: Tab content panels
│   │   ├── GeneralTab
│   │   ├── EmailTab
│   │   ├── AiTab
│   │   ├── BillingTab
│   │   ├── AuthTab
│   │   ├── DomainsTab
│   │   ├── GdprTab
│   │   ├── ReferralTab
│   │   └── IntegrationsTab
│   └── col-span-4: Sidebar
│       ├── SystemHealthCard (static placeholder)
│       ├── QuickActionsCard (wired: maintenance modal, disabled: cache/backup)
│       └── ApiLoadCard (static placeholder)
├── Floating save bar (fixed bottom, shows when dirty)
├── ClearCacheModal (UI only, CTA disabled)
├── BackupDatabaseModal (UI only, CTA disabled)
└── MaintenanceModeModal (fully wired to API)
```

### Default values for fresh install
```typescript
const DEFAULTS = {
  general: { app_name: '', app_url: '', support_email: '', app_description: '', timezone: 'UTC', maintenance_mode: 'false', maintenance_message: '' },
  email: { from_name: '', from_email: '', smtp_host: '', smtp_port: '587', smtp_user: '', smtp_pass: '', resend_api_key: '' },
  ai: { default_ai_provider: 'openai', max_iterations: '10', enable_user_ai_keys: 'false' },
  billing: { currency: 'USD', tax_rate: '0', invoice_prefix: 'INV-', bank_details: '' },
  auth: { registration_enabled: 'true', email_verification_required: 'true', google_oauth_enabled: 'false' },
  domains: { primary_domain: '', enable_subdomains: 'false', enable_custom_domains: 'false' },
  gdpr: { cookie_consent_enabled: 'false', data_retention_days: '90', deletion_grace_days: '30' },
  referral: { referral_enabled: 'false', signup_bonus_amount: '0', commission_rate: '10' },
  integrations: { recaptcha_site_key: '', recaptcha_secret_key: '', ga_measurement_id: '' },
}
```

### R&D / disabled items approach
- Show the field/button in the UI with correct visual design
- Add `opacity-50 cursor-not-allowed` + `disabled` attribute
- Add a small badge: `Sprint 3`, `Sprint 4`, `Sprint 5`, `Sprint 6`, or `R&D`
- Do NOT include disabled fields in the PUT body when saving

### Maintenance Mode modal flow
1. User clicks "Maintenance Mode" in Quick Actions sidebar
2. Modal opens (MaintenanceModeModal)
3. User clicks "Enable Maintenance"
4. Calls `PUT /api/v1/admin/settings/general` with `{ maintenance_mode: "true" }`
5. Modal closes, toast shown, General tab's maintenance_mode toggle updates to reflect new state

---

## 8. Quick Reference Table

| Tab | Sprint 2 Keys (implement) | Extra Fields (disabled) | API Endpoint | Ready? |
|---|---|---|---|---|
| General | `app_name`, `app_url`, `support_email`, `app_description`, `timezone`, `maintenance_mode`, `maintenance_message` | — | `PUT /admin/settings/general` | ✅ |
| Email | `from_name`, `from_email`, `smtp_host`, `smtp_port`, `smtp_user`, `smtp_pass`, `resend_api_key` | Reply-To (S3), Test Email (R&D), Delivery Logs (R&D) | `PUT /admin/settings/email` | ✅ |
| AI | `default_ai_provider`, `max_iterations`, `enable_user_ai_keys` | Model Selection (S3), Prompt Detection (S3), Context Caching (S3) | `PUT /admin/settings/ai` | ✅ |
| Billing | `currency`, `tax_rate`, `invoice_prefix`, `bank_details` | Free Trial Days (S3), Yearly Billing (S3), Auto-Renew (S3) | `PUT /admin/settings/billing` | ✅ |
| Auth | `registration_enabled`, `email_verification_required`, `google_oauth_enabled` | Google Client ID/Secret (S4), Magic Link (S5), Session Duration (S5), MFA (S5) | `PUT /admin/settings/auth` | ✅ |
| Domains | `primary_domain`, `enable_subdomains`, `enable_custom_domains` | Static IP (S5), SSL card (S5), Custom Domains list (S5) | `PUT /admin/settings/domains` | ✅ |
| GDPR | `cookie_consent_enabled`, `data_retention_days`, `deletion_grace_days` | Banner Message (S6), Privacy URL (S6), Granular Consents (S6) | `PUT /admin/settings/gdpr` | ✅ |
| Referral | `referral_enabled`, `signup_bonus_amount`, `commission_rate` | Cookie Lifetime (S6), Min Payout (S6), Auto-Approval (S6) | `PUT /admin/settings/referral` | ✅ |
| Integrations | `recaptcha_site_key`, `recaptcha_secret_key`, `ga_measurement_id` | Sentry DSN (S6), Crisp ID (S6) | `PUT /admin/settings/integrations` | ✅ |
| Clear Cache modal | — | Entire feature (R&D) | None | ⚠️ R&D |
| Backup Database modal | — | Entire feature (R&D) | None | ⚠️ R&D |
| Maintenance Mode modal | `maintenance_mode` (general group) | — | `PUT /admin/settings/general` | ✅ |
| System Health sidebar | — | Entire feature (R&D) | None | ⚠️ Static |
| API Load Distribution sidebar | — | Entire feature (R&D) | None | ⚠️ Static |

Legend: S3 = Sprint 3, S4 = Sprint 4, S5 = Sprint 5, S6 = Sprint 6, R&D = no sprint planned
