# Sprint 2 — Reference Guide
**App:** WebSwiftAI  
**Frontend:** http://localhost:3000  
**API:** http://localhost:4000

---

## Login Credentials

### Admin Account
| Field | Value |
|-------|-------|
| Email | admin@webswiftai.local |
| Password | admin123! |
| Role | admin |
| Access | Everything — dashboard + all /admin/* pages |

### Test User Accounts
| Email | Password | Role | Status |
|-------|----------|------|--------|
| test@example.com | Password123! | user | active |
| audit@example.com | Password123! | user | active |
| audit2@example.com | Password123! | user | active |
| testaudit@example.com | Password123! | user | suspended |

> The suspended user cannot log in — use it to test the suspend flow.

---

## Roles

There are 2 roles in the system:

| Role | Description | Access |
|------|-------------|--------|
| `admin` | Platform administrator | Full access: dashboard + /admin/* + all API admin endpoints |
| `user` | Regular platform user | Dashboard only: /dashboard/* — redirected away from /admin/* |

Role is set in the `users.role` DB column and embedded in the JWT payload.

---

## Plans

| Name | Slug | Price | Build Credits/mo | Custom Domains | Firebase |
|------|------|-------|-----------------|----------------|----------|
| Free | free | $0 | 50,000 | No | No |
| Pro | pro | $29 | 500,000 | Yes (5) | Yes |
| Business | business | $99 | 2,000,000 | Unlimited | Yes (custom) |

---

## All Pages — Sprint 2

### Auth Pages (public, no login required)

| URL | Description |
|-----|-------------|
| http://localhost:3000/login | Login with email/password or Google |
| http://localhost:3000/register | Create new account — sends verification email |
| http://localhost:3000/forgot-password | Enter email → receive reset link |
| http://localhost:3000/reset-password?token=...&email=... | Set new password via emailed link |
| http://localhost:3000/verify-email?token=...&email=... | Auto-verifies email on load, redirects to /dashboard |
| http://localhost:3000/maintenance | Shown to non-admin users when maintenance mode is on |
| http://localhost:3000/install | 4-step installer wizard (redirects to /login if already installed) |

### Dashboard Pages (requires login — any role)

| URL | Description |
|-----|-------------|
| http://localhost:3000/dashboard | Main dashboard home |
| http://localhost:3000/dashboard/settings | Profile settings — name, locale, avatar upload/remove |
| http://localhost:3000/dashboard/settings/ai | AI settings — provider selector, API keys (masked), sound prefs |

### Admin Pages (requires login with role = admin)

| URL | Description |
|-----|-------------|
| http://localhost:3000/admin | Overview — stats cards, revenue chart, builds chart |
| http://localhost:3000/admin/users | Users list — DataTable with search, filters, row actions |
| http://localhost:3000/admin/users/:id | User detail — edit form, credit adjustment, subscription history |
| http://localhost:3000/admin/settings | System settings — 9-tab form (General, Auth, AI, Email, Billing, Domains, Integrations, Referral, GDPR) |
| http://localhost:3000/admin/landing | Landing page editor — section CRUD, content editing, item management |

> Non-admin users visiting any /admin/* page are redirected to /dashboard.

---

## All Components — Sprint 2

### UI Primitives (apps/web/components/ui/)

| Component | File | Description |
|-----------|------|-------------|
| Avatar | avatar.tsx | Circular avatar with initials fallback |
| Badge | badge.tsx | Status/role label pill |
| Button | button.tsx | Primary action button (Sprint 1) |
| Dropdown Menu | dropdown-menu.tsx | Radix-based dropdown |
| Input | input.tsx | Text input (Sprint 1) |
| Select | select.tsx | Dropdown select |
| Skeleton | skeleton.tsx | Loading placeholder |
| Switch | switch.tsx | Toggle on/off |
| Table | table.tsx | HTML table wrapper |
| Tabs | tabs.tsx | Tab container + panels |
| Textarea | textarea.tsx | Multi-line text input |

### Admin Components (apps/web/components/admin/)

| Component | File | Description |
|-----------|------|-------------|
| DataTable | DataTable.tsx | TanStack Table — server-side pagination, debounced search, skeleton loading, empty state |
| ImpersonationBanner | ImpersonationBanner.tsx | Amber banner shown in dashboard when admin is impersonating a user |
| SettingsTabs | SettingsTabs.tsx | 9-tab settings form with dirty state detection and per-tab save |
| StatsCard | StatsCard.tsx | Metric card with icon, value, label, trend indicator |
| UserActionsMenu | UserActionsMenu.tsx | Row dropdown: Edit, Suspend/Activate, Impersonate, Adjust Credits |

### Shared Components (apps/web/components/shared/)

| Component | File | Description |
|-----------|------|-------------|
| AdminSidebar | AdminSidebar.tsx | Left nav for all /admin/* pages |
| Sidebar | Sidebar.tsx | Left nav for /dashboard/* pages (Sprint 1) |

---

## API Endpoints — Sprint 2

### Public (no auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /health | DB + Redis health check |
| POST | /api/v1/auth/register | Register new user |
| POST | /api/v1/auth/login | Login → JWT pair |
| POST | /api/v1/auth/refresh | Refresh access token |
| POST | /api/v1/auth/forgot-password | Send password reset email |
| POST | /api/v1/auth/reset-password | Reset password with token |
| POST | /api/v1/auth/verify-email | Verify email with token |
| POST | /api/v1/auth/google | Google OAuth — verify idToken, return JWT pair |
| GET | /api/v1/system/status | Maintenance mode status |
| GET | /api/v1/install/status | Installer status |
| POST | /api/v1/install/database | Test DB connection |
| POST | /api/v1/install/admin | Create admin user |
| POST | /api/v1/install/complete | Mark install complete |

### Authenticated (Bearer token required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/auth/me | Current user + plan + subscription |
| POST | /api/v1/auth/logout | Blacklist refresh token |
| POST | /api/v1/auth/resend-verification | Resend verification email |
| GET | /api/v1/profile | Get profile + AI settings + consents |
| PUT | /api/v1/profile | Update name / locale |
| PUT | /api/v1/profile/password | Change password |
| POST | /api/v1/profile/avatar | Upload avatar (max 2MB, image only) |
| DELETE | /api/v1/profile/avatar | Remove avatar |
| GET | /api/v1/profile/ai-settings | Get AI settings (has* flags only) |
| PUT | /api/v1/profile/ai-settings | Save AI keys (encrypted) + sound prefs |

### Admin only (Bearer token + role=admin)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/admin/stats/overview | Platform stats + 30-day charts |
| GET | /api/v1/admin/users | List users (paginated, filterable) |
| POST | /api/v1/admin/users | Create user |
| GET | /api/v1/admin/users/:id | Get user detail |
| PUT | /api/v1/admin/users/:id | Update user |
| DELETE | /api/v1/admin/users/:id | Delete user |
| POST | /api/v1/admin/users/:id/suspend | Suspend user + invalidate sessions |
| POST | /api/v1/admin/users/:id/impersonate | Get JWT as that user |
| POST | /api/v1/admin/users/:id/build-credits/adjust | Add/remove build credits |
| POST | /api/v1/admin/impersonate/exit | Return to admin session (auth only, not admin role) |
| GET | /api/v1/admin/settings | Get all system settings grouped |
| PUT | /api/v1/admin/settings/:group | Save settings for a group |
| GET | /api/v1/admin/landing/sections | Get all landing sections with content + items |
| POST | /api/v1/admin/landing/sections | Create section |
| PUT | /api/v1/admin/landing/sections/:id | Update section |
| DELETE | /api/v1/admin/landing/sections/:id | Delete section |
| PUT | /api/v1/admin/landing/sections/:id/content | Upsert content (locale + field + value) |
| POST | /api/v1/admin/landing/sections/:id/items | Add item to section |
| PUT | /api/v1/admin/landing/sections/:id/items/:key | Update item |
| DELETE | /api/v1/admin/landing/sections/:id/items/:key | Delete item |

---

## Impersonation Flow

1. Login as admin → go to /admin/users
2. Click row actions → Impersonate
3. You are now browsing as that user — amber banner appears at top of /dashboard
4. Banner shows: "You are viewing as {name} ({email})"
5. Click "Exit impersonation" → returns to admin session → redirected to /admin/users

---

## Maintenance Mode

To enable: go to /admin/settings → General tab → toggle Maintenance Mode on → Save  
Effect: all non-admin users redirected to /maintenance  
Admin users are never affected.

---

## What's NOT in Sprint 2 (coming later)

| Feature | Sprint |
|---------|--------|
| Billing / subscriptions / payments | Sprint 3 |
| AI builder / chat / projects | Sprint 4 |
| Custom domains / publishing | Sprint 5 |
| Referrals / notifications / GDPR tools | Sprint 6 |
| Admin pages: Plans, Transactions, Plugins, Templates, Languages, Referrals, Cron Jobs | Future |
