# Sprint 3 — Pages & Stitch Design Verification

**Generated:** 2026-03-24  
**Purpose:** Document all pages required for Sprint 3 and verify against available Stitch designs  
**Source:** DOC12 (Module Tracker), DOC14 (Page Content), Stitch design folder listing

---

## Sprint 3 Scope

**Modules:** 1.3.1 through 1.3.6  
**Sprint Name:** Plans, Billing & Subscriptions  
**Weeks:** 5–6

---

## Pages Required for Sprint 3

### USER-FACING PAGES (Dashboard Area)

| # | Page Name | URL | File Path | Module | Stitch Folder | Status |
|---|-----------|-----|-----------|--------|---------------|--------|
| 1 | Billing Dashboard | `/dashboard/billing` | `apps/web/app/dashboard/billing/page.tsx` | 1.3.3 — StripePayments | `billing/` | ✅ EXISTS |
| 2 | Plan Selection | `/dashboard/billing/plans` | `apps/web/app/dashboard/billing/plans/page.tsx` | 1.3.3 — StripePayments | `plans/` | ✅ EXISTS |

**Total User Pages:** 2

---

### ADMIN PAGES

| # | Page Name | URL | File Path | Module | Stitch Folder | Status |
|---|-----------|-----|-----------|--------|---------------|--------|
| 3 | Admin Plans | `/admin/plans` | `apps/web/app/admin/plans/page.tsx` | 1.3.1 — AdminPlans | `admin_plans/` | ✅ EXISTS |
| 4 | Admin Plugins | `/admin/plugins` | `apps/web/app/admin/plugins/page.tsx` | 1.3.2 — PluginSystem | `admin_plugins/` | ✅ EXISTS |
| 5 | Admin Subscriptions | `/admin/subscriptions` | `apps/web/app/admin/subscriptions/page.tsx` | 1.3.5 — BankTransferPayments | `admin_subscriptions/` | ✅ EXISTS |
| 6 | Admin Transactions | `/admin/transactions` | `apps/web/app/admin/transactions/page.tsx` | 1.3.5 — BankTransferPayments | `admin_transactions/` | ✅ EXISTS |

**Total Admin Pages:** 4

---

## TOTAL PAGES FOR SPRINT 3: 6

---

## Stitch Design Verification

### Available Stitch Folders (Sprint 3)

All Sprint 3 Stitch designs are located in:
```
stich_designs/stitch_page_content_ui_sections_map_doc14/
```

| Stitch Folder | Contains | Used By | Verified |
|---------------|----------|---------|----------|
| `billing/` | `code.html`, `screen.png` | `/dashboard/billing` | ✅ |
| `plans/` | `code.html`, `screen.png` | `/dashboard/billing/plans` | ✅ |
| `admin_plans/` | `code.html`, `screen.png` | `/admin/plans` | ✅ |
| `admin_plugins/` | `code.html`, `screen.png` | `/admin/plugins` | ✅ |
| `admin_subscriptions/` | `code.html`, `screen.png` | `/admin/subscriptions` | ✅ |
| `admin_transactions/` | `code.html`, `screen.png` | `/admin/transactions` | ✅ |

**Total Stitch Folders Required:** 6  
**Total Stitch Folders Available:** 6  
**Match:** ✅ 100%

---

## Page Details

### 1. Billing Dashboard (`/dashboard/billing`)

**Purpose:** Show user's current subscription plan, billing status, and transaction history

**Key Sections:**
- Page Header with "Manage subscription" button (Stripe portal)
- Current Plan Card (plan name, price, status, renewal date, build credits usage bar)
- Transaction History table (date, description, amount, status, download invoice)

**Components:**
- `BillingDashboard.tsx` — main page component
- `TransactionTable.tsx` — transaction history table
- Credit usage bar (inline in BillingDashboard — NOT a separate CreditDisplay.tsx per DOC11)

**Stitch Reference:** `billing/screen.png` + `billing/code.html`

---

### 2. Plan Selection (`/dashboard/billing/plans`)

**Purpose:** Display all available plans for user to select and subscribe

**Key Sections:**
- Page Header with title and subtitle
- Billing Period Toggle (Monthly/Yearly with "save 20%" badge)
- Plan Cards Grid (3 columns: Free, Pro, Business)
- Payment Method Modal (Stripe, PayPal, Bank Transfer, Referral Credits)

**Components:**
- `PlanCard.tsx` — individual plan card
- `PaymentModal.tsx` — payment method selection modal
- `PaymentMethodSelector.tsx` — gateway selector (DOC11 §D.13 name)
- `BankTransferInstructions.tsx` — bank transfer details

**Stitch Reference:** `plans/screen.png` + `plans/code.html`

**Note:** DOC11 names this component `PaymentMethodSelector.tsx`, NOT `GatewaySelector.tsx`

---

### 3. Admin Plans (`/admin/plans`)

**Purpose:** Create, edit, reorder, and delete subscription plans

**Key Sections:**
- Page Header with "Add plan" button
- Plans Grid (drag-to-reorder, 3 columns)
- Each card: drag handle, plan name, "Most popular" badge, price, limits summary, features list, active subscribers count, Edit/Delete buttons
- PlanForm Modal (create/edit)

**Components:**
- `AdminPlanCard.tsx` — draggable plan card
- `PlanFormModal.tsx` — create/edit plan modal

**Stitch Reference:** `admin_plans/screen.png` + `admin_plans/code.html`

**Features:**
- Drag-to-reorder with visual feedback
- "Most Popular" card: `border-2 border-[var(--brand-primary)]`, `scale-105` transform
- Bottom stats row: Plan Adoption %, Avg Revenue/User, Active Subscriptions
- "Save Order" button appears after drag

---

### 4. Admin Plugins (`/admin/plugins`)

**Purpose:** Activate, deactivate, and configure payment gateway plugins

**Key Sections:**
- Page Header with title and subtitle
- Plugin Cards Grid (3 cards: Stripe, PayPal, Bank Transfer)
- Each card: plugin icon, name, description, status toggle, configuration status, "Configure" button
- PluginConfigModal (dynamic form based on plugin type)

**Components:**
- `PluginCard.tsx` — plugin card with toggle
- `PluginConfigModal.tsx` — dynamic config form

**Stitch Reference:** `admin_plugins/screen.png` + `admin_plugins/code.html`

**Plugin Config Fields:**
- **Stripe:** Secret key, Publishable key, Webhook secret
- **PayPal:** Client ID, Client secret, Mode (Sandbox/Live)
- **Bank Transfer:** Bank name, Account name, Account number, Routing number, SWIFT/BIC, Payment instructions

**Footer Stats:** Total Plugins, Active Now, Monthly Volume, Success Rate

---

### 5. Admin Subscriptions (`/admin/subscriptions`)

**Purpose:** View and manage all user subscriptions

**Key Sections:**
- Filter Bar (search, status, plan, gateway filters)
- Stats Bento Grid (MRR, Active Subscribers, Churn Rate)
- Subscriptions DataTable (user, plan, status, gateway, amount, dates, actions)
- Row actions: Extend, Cancel, Add Note

**Components:**
- `SubscriptionTable.tsx` — main data table

**Stitch Reference:** `admin_subscriptions/screen.png` + `admin_subscriptions/code.html`

**Status Badge Colors:**
- Active = emerald
- Past Due = amber
- Trialing = slate
- Cancelled = rose

---

### 6. Admin Transactions (`/admin/transactions`)

**Purpose:** View all payment transactions and approve/reject pending bank transfers

**Key Sections:**
- Pending Bank Transfers Banner (conditional, amber, shown when pending transfers exist)
- Filter Bar (search, status, gateway, date range)
- Stats Row (Monthly Revenue, Total Volume, Success Rate, Failed Charges)
- Transactions DataTable (user, reference, description, gateway, amount, status, date, actions)
- Row actions: Download invoice, Approve/Reject (bank transfers only)

**Components:**
- `TransactionAdminTable.tsx` — main data table

**Stitch Reference:** `admin_transactions/screen.png` + `admin_transactions/code.html`

**Status Badge Colors:**
- Pending = amber
- Successful = emerald
- Failed = rose

**Special Features:**
- Pending bank transfers banner with "Review Now" button
- Approve (emerald) + Reject (rose) buttons for pending bank transfers
- Export CSV button in page header

---

## Components Summary

### New Components for Sprint 3

**Billing Components** (`apps/web/components/billing/`):
1. `PlanCard.tsx` — plan card (free/pro/business variants)
2. `BillingDashboard.tsx` — current plan + transaction history
3. `TransactionTable.tsx` — user transaction history table
4. `PaymentModal.tsx` — payment method + checkout modal
5. `PaymentMethodSelector.tsx` — gateway selector (DOC11 name)
6. `BankTransferInstructions.tsx` — bank transfer details
7. `InvoiceDownload.tsx` — invoice download button

**Admin Billing Components** (`apps/web/components/admin/billing/`):
1. `AdminPlanCard.tsx` — draggable plan card
2. `PlanFormModal.tsx` — create/edit plan modal
3. `PluginCard.tsx` — plugin card with toggle
4. `PluginConfigModal.tsx` — dynamic config form
5. `SubscriptionTable.tsx` — admin subscriptions table
6. `TransactionAdminTable.tsx` — admin transactions table

**Total New Components:** 13

---

## API Endpoints Summary

### User-Facing Billing Endpoints

**Public:**
- `GET /api/v1/plans` — list all active plans

**Authenticated:**
- `GET /api/v1/billing/subscription` — get user's current subscription
- `POST /api/v1/billing/subscribe` — create checkout session
- `POST /api/v1/billing/cancel` — cancel subscription
- `POST /api/v1/billing/portal` — create Stripe portal session
- `GET /api/v1/billing/invoice/:transactionId` — download invoice PDF
- `GET /api/v1/projects/:id/build-credits` — get build credits info

### Admin Endpoints

**Plans:**
- `GET /api/v1/admin/plans`
- `POST /api/v1/admin/plans`
- `PUT /api/v1/admin/plans/:id`
- `DELETE /api/v1/admin/plans/:id`
- `PUT /api/v1/admin/plans/reorder`
- `POST /api/v1/admin/plans/:id/templates`
- `DELETE /api/v1/admin/plans/:id/templates/:templateId`

**Plugins:**
- `GET /api/v1/admin/plugins`
- `PUT /api/v1/admin/plugins/:slug/config`
- `POST /api/v1/admin/plugins/:slug/activate`
- `POST /api/v1/admin/plugins/:slug/deactivate`

**Subscriptions:**
- `GET /api/v1/admin/subscriptions`
- `GET /api/v1/admin/subscriptions/:id`
- `PUT /api/v1/admin/subscriptions/:id`
- `DELETE /api/v1/admin/subscriptions/:id`

**Transactions:**
- `GET /api/v1/admin/transactions`
- `GET /api/v1/admin/transactions/:id`
- `POST /api/v1/admin/transactions/:id/approve`
- `POST /api/v1/admin/transactions/:id/reject`

**Webhooks:**
- `POST /api/v1/webhooks/stripe`
- `POST /api/v1/webhooks/paypal`

---

## Verification Summary

✅ **All 6 pages have corresponding Stitch designs**  
✅ **All Stitch folders contain both `screen.png` and `code.html`**  
✅ **No missing Stitch designs for Sprint 3**  
✅ **No extra pages required beyond the 6 documented**

---

## Notes

1. **Credit Display Component:** Per DOC11 §D.11, `CreditDisplay.tsx` is a Sprint 4 builder component. For Sprint 3, the credit usage bar is rendered inline within `BillingDashboard.tsx`.

2. **PaymentMethodSelector vs GatewaySelector:** DOC11 §D.13 names this component `PaymentMethodSelector.tsx`. The generation prompt §9.2 calls it `GatewaySelector.tsx`. DOC11 is the file structure authority — use `PaymentMethodSelector.tsx`.

3. **PluginManager Path:** Per DOC12 §1.3.2 FILES and DOC7 §7.3, PluginManager lives at `apps/api/src/plugins/PluginManager.ts` — NOT `apps/api/src/lib/pluginManager.ts`.

4. **Method Naming Conflict:** The generation prompt §4–6 uses `createCheckoutSession()`. DOC7 §7.2 uses `initPayment()`. The generation prompt takes precedence for Sprint 3 spec content.

5. **Bank Transfer Reference Format:** `WSA-{YYYYMMDD}-{6charHex}` per generation prompt §Section 7 and requirements.md FR-1.3.5.

6. **Admin Bypass:** All plan enforcement middleware must check `req.user.role === 'admin'` and bypass checks for admin users (generation prompt §Section 12 Code Integrity Rules).

7. **HTTP Status Codes:** Plan limit and credit enforcement return HTTP 402 (not 403) per generation prompt §Section 8.

---

## Conclusion

Sprint 3 requires exactly **6 pages** (2 user-facing, 4 admin), and all 6 have complete Stitch designs available. No design gaps exist. All pages are fully specified in DOC14 with detailed section breakdowns, component lists, and data sources.
