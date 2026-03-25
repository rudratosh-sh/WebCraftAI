# Sprint 3 — Plans, Billing & Subscriptions
## Requirements

**Sprint scope:** Modules 1.3.1 – 1.3.6 (DOC12)
**Status:** NOT_STARTED
**Source of truth:** DOC2 (schema), DOC3 (API), DOC6 (jobs), DOC7 (plugins), DOC9 (phase plan), DOC11 (file structure), DOC12 (module tracker)

---

## 1. Overview

Sprint 3 implements the complete monetisation layer: plan management, payment gateway plugins, subscription lifecycle, transaction recording, invoice generation, and plan enforcement middleware. All 29 Prisma models already exist in the schema — no new migrations are required.

---

## 2. Functional Requirements

### 2.1 Module 1.3.1 — PlanManagement (Admin)

**Source:** DOC12 §1.3.1, DOC3 Group 9, DOC14 Page 12, Stitch: `admin_plans/`

The admin must be able to create, read, update, delete, and reorder subscription plans.

**FR-1.3.1-01** — `GET /api/v1/admin/plans` returns all plans ordered by `sortOrder` ascending, including `planTemplates` relation.

**FR-1.3.1-02** — `POST /api/v1/admin/plans` creates a plan. Required fields (from DOC2 Plan model):
- `name String`
- `slug String @unique`
- `price Decimal` (single price field — NOT separate monthlyPrice/yearlyPrice)
- `billingPeriod BillingPeriod` enum: `monthly | yearly | lifetime`
- `monthlyBuildCredits BigInt` (credits reset monthly regardless of billingPeriod)
- `isActive Boolean`
- `sortOrder Int`

Optional fields: `description`, `features Json?` (stored as `string[]` — marketing bullet points, NOT key-value object), `isPopular`, `aiProviderId`, `builderId`, `maxProjects`, `allowUserAiApiKey`, `enableSubdomains`, `maxSubdomainsPerUser`, `allowPrivateVisibility`, `enableCustomDomains`, `maxCustomDomainsPerUser`, `enableFirebase`, `allowUserFirebaseConfig`, `enableFileStorage`, `maxStorageMb BigInt?`, `maxFileSizeMb`, `allowedFileTypes Json?`.

**FR-1.3.1-03** — `PUT /api/v1/admin/plans/:id` updates any plan field. Changing `price` or `billingPeriod` does NOT retroactively affect existing subscriptions.

**FR-1.3.1-04** — `DELETE /api/v1/admin/plans/:id` is blocked if any active subscription references this plan (returns `plan/has_active_subscriptions`). Soft-delete is not used — plans are hard-deleted only when safe.

**FR-1.3.1-05** — `PUT /api/v1/admin/plans/reorder` accepts `[{ id, sortOrder }]` and bulk-updates `sortOrder` values. This controls display order on the public pricing page.

**FR-1.3.1-06** — `POST /api/v1/admin/plans/:id/templates` assigns a `PlanTemplate` record linking a plan to a template. `DELETE /api/v1/admin/plans/:id/templates/:templateId` removes the assignment.

**UI (DOC14 Page 12, Stitch `admin_plans/`):**
- Card grid layout (3 columns desktop). Each card shows: plan name, price + billingPeriod, `monthlyBuildCredits`, `maxProjects`, `maxSubdomainsPerUser`, `features` as bullet list, active/inactive badge, drag handle for reorder.
- "Most Popular" badge on card where `isPopular = true`.
- Edit and Delete icon buttons per card.
- "Add plan" button opens a modal form.
- Bottom stats row: plan adoption %, avg revenue/user, active subscription count.
- "Save Order" button appears after drag-reorder.

---

### 2.2 Module 1.3.2 — PaymentGatewayPlugins

**Source:** DOC12 §1.3.2, DOC7 (all sections), DOC3 Group 17, DOC14 Page 26, Stitch: `admin_plugins/`

The system supports three payment gateways as plugins: Stripe, PayPal, and Bank Transfer. Plugins are pre-seeded in the `Plugin` table (DOC2 seed). Admin configures them; the plugin system loads them at runtime.

**FR-1.3.2-01** — `GET /api/v1/admin/plugins` returns all plugins with `type = 'payment_gateway'`. Config fields are decrypted for display (sensitive fields masked as `****`).

**FR-1.3.2-02** — `PUT /api/v1/admin/plugins/:slug/config` saves plugin configuration. Sensitive fields (marked `sensitive: true` in `metadata.configSchema`) are encrypted with AES-256-GCM via `encryption.ts` before storing in `Plugin.config String? @db.Text`.
[Fix Extra-1: path uses `:slug` per DOC3 Group 17 and DOC12 §1.3.2 DONE CRITERIA]

**FR-1.3.2-03** — `POST /api/v1/admin/plugins/:slug/activate` sets `Plugin.status` to `active`. A plugin cannot be activated if required config fields are missing (returns `plugin/config_incomplete`).
`POST /api/v1/admin/plugins/:slug/deactivate` sets `Plugin.status` to `inactive`.
[Fix Extra-1: paths use `:slug` per DOC3 Group 17]

**FR-1.3.2-04** — The `PluginManager` (DOC7 §7.3, file: `apps/api/src/plugins/PluginManager.ts`) loads active payment gateway plugins at startup. It reads `Plugin.slug` to resolve the file path under `apps/api/src/plugins/gateways/`.
[Fix Extra-2: PluginManager path is `apps/api/src/plugins/PluginManager.ts` per DOC7 §7.3 and DOC12 §1.3.2 FILES]

**FR-1.3.2-05** — Each gateway plugin implements the `PaymentGatewayPlugin` interface (DOC7 §7.2). The interface defines 8 methods. The primary payment initiation method is `createCheckoutSession(params)` as used throughout the generation prompt §4–6.
> **Conflict note (Extra-3):** DOC7 §7.2 defines the method as `initPayment(params)`. The generation prompt §4, §5, §6 consistently uses `createCheckoutSession()`. Per the user instruction, the generation prompt takes precedence for spec content. Method name is `createCheckoutSession()`. DOC7 §7.2 uses `initPayment()` — this discrepancy is noted and must be resolved at implementation time by the developer.

Interface methods (from DOC7 §7.2, with method name aligned to generation prompt):
- `createCheckoutSession(params)` — returns `{ url, sessionId }` for redirect-based checkout [prompt §4–6; DOC7 §7.2 calls this `initPayment`]
- `handleWebhook(rawBody, signature)` — verifies signature and returns `WebhookEvent`
- `callback(query)` — handles callback after user completes payment, returns redirect URL [DOC7 §7.2]
- `cancelSubscription(externalSubscriptionId)` — cancels at gateway
- `getSubscriptionStatus(subscriptionId)` — fetches current status from gateway [DOC7 §7.2]
- `getSupportedCurrencies()` — returns supported currency codes [DOC7 §7.2]
- `supportsAutoRenewal()` — whether gateway supports automatic renewal [DOC7 §7.2]
- `requiresManualApproval()` — whether gateway requires manual admin approval [DOC7 §7.2]

**FR-1.3.2-06 — Stripe plugin** (`apps/api/src/plugins/gateways/stripe/stripe.plugin.ts`):
- Uses `stripe` npm package (to be added to `apps/api/package.json`)
- `createCheckoutSession` creates a Stripe Checkout Session with `mode: 'subscription'`
- Webhook endpoint: `POST /api/v1/webhooks/stripe` — verifies with `stripe.webhooks.constructEvent(rawBody, sig, webhookSecret)`
- Handles events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
- `stripeCustomerId` is stored on the `User` model (DOC2 User.stripeCustomerId)

**FR-1.3.2-07 — PayPal plugin** (`apps/api/src/plugins/gateways/paypal/paypal.plugin.ts`):
- Uses `@paypal/checkout-server-sdk` npm package (DOC7 §7.4)
- `createCheckoutSession` creates a PayPal order/subscription
- Webhook endpoint: `POST /api/v1/webhooks/paypal`
- Handles events: `BILLING.SUBSCRIPTION.ACTIVATED`, `BILLING.SUBSCRIPTION.CANCELLED`, `PAYMENT.SALE.COMPLETED`

**FR-1.3.2-08 — Bank Transfer plugin** (`apps/api/src/plugins/gateways/bank-transfer/bankTransfer.plugin.ts`):
- No external SDK required
- `createCheckoutSession` returns bank account details from config + a unique reference code (format: `WSA-{YYYYMMDD}-{6charHex}` per generation prompt §Section 7)
- Transactions are created with `status: 'pending'` — admin manually approves via `POST /api/v1/admin/transactions/:id/approve`
- Bank transfer reference stored in `Transaction.metadata Json?`

**UI (DOC14 Page 26, Stitch `admin_plugins/`):**
- 3-column card grid: Stripe, PayPal, Bank Transfer
- Each card: plugin icon, name, description, active/inactive toggle, configured/not-configured status dot
- "Configure" button opens a modal with fields from `metadata.configSchema`
- Modal shows webhook URL hint (e.g. `https://api.yourplatform.com/api/v1/webhooks/stripe`)
- Footer stats: total plugins, active count, monthly volume, success rate

---

### 2.3 Module 1.3.3 — SubscriptionCheckout (User-facing)

**Source:** DOC12 §1.3.3, DOC3 Group 12, DOC14 Pages 13 & 24, Stitch: `plans/`, `billing/`

Users can view available plans and subscribe via a payment gateway checkout flow.

**FR-1.3.3-01** — `GET /api/v1/plans` returns all plans where `isActive = true`, ordered by `sortOrder`. Includes `features string[]` and all limit fields. Does NOT require authentication.

**FR-1.3.3-02** — `POST /api/v1/billing/subscribe` (authenticated) accepts `{ planId, gateway }` and:
1. Validates the plan is active
2. Loads the active plugin for the specified gateway
3. Calls `plugin.createCheckoutSession({ userId, planId, price, billingPeriod, successUrl, cancelUrl })`
4. Creates a `Subscription` record with `status: 'pending'`
5. Returns `{ checkoutUrl, subscriptionId }`

The `successUrl` and `cancelUrl` are constructed from `APP_URL` (DOC1 env var) — NOT separate `STRIPE_SUCCESS_URL`/`STRIPE_CANCEL_URL` env vars.

**FR-1.3.3-03** — `GET /api/v1/billing/subscription` (authenticated) returns the user's current active subscription with plan details.

**FR-1.3.3-04** — `POST /api/v1/billing/cancel` (authenticated) calls `plugin.cancelSubscription(subscription.externalSubscriptionId)` and sets `subscription.cancelAtPeriodEnd = true`. The subscription remains active until `endsAt`.

**FR-1.3.3-05** — `POST /api/v1/billing/portal` (authenticated, Stripe only) creates a Stripe Customer Portal session and returns `{ portalUrl: string }`. Returns 400 if user has no `stripeCustomerId`. Returns 400 if Stripe plugin is not active.
[Fix A7: endpoint added per generation prompt Criterion 4.4 and DOC3 Group 9]

**FR-1.3.3-06** — On successful payment webhook, the system:
1. Finds the pending subscription by `externalSubscriptionId`
2. Sets `subscription.status = 'active'`, `startsAt = now()`, `endsAt = now() + billingPeriod`
3. Sets `user.planId = plan.id`, `user.buildCredits = plan.monthlyBuildCredits`
4. Creates a `Transaction` record with `status: 'completed'`, `type: 'subscription'`, `paymentMethod` enum value matching the gateway

**FR-1.3.3-07** — The `Subscription` model fields (DOC2):
- `externalSubscriptionId String?` — gateway's subscription ID (NOT `stripeSubscriptionId`)
- `paymentMethod PaymentMethod` enum — NOT a `gateway` string field
- `status SubscriptionStatus` enum: `pending | active | past_due | cancelled | expired`
- `cancelAtPeriodEnd Boolean`
- `startsAt DateTime?`, `endsAt DateTime?`

**UI (DOC14 Pages 13 & 24, Stitch `plans/`):**
- Plans page at `/dashboard/plans`
- Monthly/Yearly billing toggle (visual only — actual billingPeriod comes from the plan record)
- 3-column plan card grid: Free (current), Pro (most popular, highlighted with border + badge), Business
- Each card: plan name, price/mo, feature list with check/block icons, CTA button
- "Current Plan" button state for active plan
- Payment modal on CTA click: cardholder name, card number, expiry, CVC, plan summary, "Confirm Upgrade" button

**UI (DOC14 Page 25, Stitch `billing/`):**
- Billing dashboard at `/dashboard/settings/billing`
- Current plan card (8/12 cols): plan name, billing period, next renewal date, price, build credits usage bar, "Change Plan" + "Buy Add-ons" buttons
- Payment method card (4/12 cols): masked card number, expiry, "Update method" link
- Transaction history table: Date, Description, Amount, Status (Paid badge), Download invoice button (hover reveal)
- "Load More" pagination
- Credit usage bar is rendered inline within `BillingDashboard.tsx` — not a separate `CreditDisplay.tsx` component (Sprint 3 scope; `CreditDisplay.tsx` belongs to Sprint 4 builder per DOC11 §D.11)
[Fix A9: CreditDisplay.tsx is Sprint 4 per DOC11 §D.11; credit bar is inline in BillingDashboard.tsx for Sprint 3]

---

### 2.4 Module 1.3.4 — AdminSubscriptions

**Source:** DOC12 §1.3.4, DOC3 Group 14, DOC14 Page 21, Stitch: `admin_subscriptions/`

Admins can view and manage all user subscriptions.

**FR-1.3.4-01** — `GET /api/v1/admin/subscriptions` returns paginated subscriptions with user and plan details. Supports filters: `status`, `paymentMethod`, `planId`, `search` (user email/name).

**FR-1.3.4-02** — `GET /api/v1/admin/subscriptions/:id` returns a single subscription with full user and plan details.

**FR-1.3.4-03** — `PUT /api/v1/admin/subscriptions/:id` allows admin to manually update: `status`, `endsAt` (extend), `cancelAtPeriodEnd`. All changes are logged to `AuditLog`.

**FR-1.3.4-04** — `DELETE /api/v1/admin/subscriptions/:id` cancels the subscription immediately (sets `status = 'cancelled'`, `endsAt = now()`). Calls `plugin.cancelSubscription()` if `externalSubscriptionId` is set.

**UI (DOC14 Page 21, Stitch `admin_subscriptions/`):**
- Stats row: MRR, active subscriber count, churn rate
- Filter bar: search input, status dropdown (All/Active/Trialing/Past Due/Canceled), gateway dropdown
- Data table columns: User (avatar + name + email), Plan (name + slug), Status badge, Gateway (icon + name), Amount (price + period), Dates (started + renews/expired), Actions
- Row actions (hover reveal): Extend (event_repeat icon), Cancel (cancel icon), Add Note (sticky_note_2 icon)
- Status badge colors: Active=emerald, Past Due=amber, Trialing=slate, Cancelled=rose

---

### 2.5 Module 1.3.5 — AdminTransactions

**Source:** DOC12 §1.3.5, DOC3 Group 16, DOC14 Page 22, Stitch: `admin_transactions/`

Admins can view all transactions and manually approve/reject bank transfer payments.

**FR-1.3.5-01** — `GET /api/v1/admin/transactions` returns paginated transactions with user details. Supports filters: `status`, `paymentMethod`, `type`, `search`, date range.

**FR-1.3.5-02** — `GET /api/v1/admin/transactions/:id` returns a single transaction with full details including `metadata`.

**FR-1.3.5-03** — `POST /api/v1/admin/transactions/:id/approve` — for bank transfer transactions with `status: 'pending'`:
1. Sets `transaction.status = 'completed'`
2. Activates the associated subscription (same logic as webhook handler in FR-1.3.3-06)
3. Logs to `AuditLog`

**FR-1.3.5-04** — `POST /api/v1/admin/transactions/:id/reject` — sets `transaction.status = 'failed'`, sets associated subscription `status = 'cancelled'`.

**FR-1.3.5-05** — `GET /api/v1/billing/invoice/:transactionId` (authenticated, user-scoped) generates and returns a PDF invoice for the transaction. The user can only download their own invoices.

**FR-1.3.5-06** — The `Transaction` model fields (DOC2):
- `transactionId String @unique` — internal auto-generated ID
- `externalTransactionId String?` — gateway's transaction/charge ID
- `paymentMethod PaymentMethod` enum (NOT a string `gateway` field)
- `type TransactionType` enum: `subscription | addon | refund | manual`
- `status TransactionStatus` enum: `pending | completed | failed | refunded`
- `amount Decimal`, `currency String`
- `metadata Json?` — stores bank transfer reference, gateway response, etc.

**UI (DOC14 Page 22, Stitch `admin_transactions/`):**
- Stats row: Monthly Revenue, Total Volume, Success Rate, Failed Charges
- Pending bank transfers banner (amber, left-border accent) with "Review Now" button — shown only when pending bank transfers exist
- Data table columns: User (avatar + name + email), Reference (`transactionId`), Description, Gateway (icon + name), Amount, Status badge, Date, Actions
- Row actions: Approve (emerald) + Reject (rose) buttons for pending bank transfers; kebab menu for others
- Status badge colors: Pending=amber, Successful=emerald, Failed=rose
- Export CSV button
- Pagination

---

### 2.6 Module 1.3.6 — BillingCore (Middleware & Jobs)

**Source:** DOC12 §1.3.6, DOC6 §resetBuildCreditsJob, DOC3 Group 16

This module implements the enforcement layer: plan limit middleware, credits middleware, and background jobs.

**FR-1.3.6-01 — `plan.middleware.ts`** (DOC12 naming, DOC11 path: `apps/api/src/middleware/plan.middleware.ts`):
- Admin users (`req.user.role === 'admin'`) bypass all plan enforcement checks — always call `next()` immediately [Fix A3: per generation prompt §Section 12 Code Integrity Rules]
- `requirePlanFeature(feature)` — checks `user.plan[feature]` boolean, returns `plan/feature_not_available` if false
- `enforcePlanLimit('projects')` — checks `user._count.projects < plan.maxProjects` (null = unlimited), returns `project/plan_limit_reached` with HTTP 402 if at limit [Fix A4: 402 per generation prompt §Section 8]

**FR-1.3.6-02 — `credits.middleware.ts`** (DOC12 naming, DOC11 path: `apps/api/src/middleware/credits.middleware.ts`):
- Admin users (`req.user.role === 'admin'`) bypass credit checks — always call `next()` immediately [Fix A3: per generation prompt §Section 12 Code Integrity Rules]
- Checks `user.buildCredits > 0` OR `user.allowUserAiApiKey && user.aiApiKey != null`
- Returns HTTP 402 with `credits/insufficient` and `{ required, remaining }` if neither condition is met [Fix A4: 402 per generation prompt §Section 8]

**FR-1.3.6-03 — `GET /api/v1/projects/:id/build-credits`** (authenticated):
Returns `{ remaining: number, total: number, usingOwnKey: boolean, selectedModelCost: number }`.
This endpoint is a Sprint 3 prerequisite for Sprint 4 builder UI (generation prompt Criterion 7.3).
[Fix A8: endpoint added per generation prompt Criterion 7.3]

**FR-1.3.6-04 — `resetBuildCreditsJob`** (DOC6 §resetBuildCreditsJob):
- Runs on the 1st of each month at 00:00 UTC (cron: `0 0 1 * *`)
- For each user with an active subscription: sets `user.buildCredits = plan.monthlyBuildCredits`, sets `user.creditsResetAt = now()`
- Does NOT delete `BuildCreditUsage` records (DOC6 is explicit — it only resets the counter)
- Logs each reset to `CronLog`

**FR-1.3.6-05 — `manageSubscriptionsJob`**:
- Runs daily at 01:00 UTC (cron: `0 1 * * *`)
- Finds subscriptions where `endsAt < now()` and `status = 'active'`
- Sets `status = 'expired'`
- Sets `user.planId = freePlanId` (downgrades user to free plan)
- Logs to `CronLog`

**FR-1.3.6-06** — Both jobs are registered in `apps/api/src/jobs/scheduler.ts` using the existing BullMQ/node-cron pattern established in Sprint 2.

---

## 3. Non-Functional Requirements

**NFR-01 — Security:** Plugin config sensitive fields (API keys, webhook secrets) are encrypted at rest using AES-256-GCM via the existing `encryption.ts` lib. Keys are never logged or returned in plaintext.

**NFR-02 — Webhook idempotency:** Webhook handlers check for duplicate `externalTransactionId` before processing. Duplicate events are acknowledged (200) but not re-processed.

**NFR-03 — Audit trail:** All admin mutations to plans, subscriptions, and transactions are logged to `AuditLog` with `action`, `entityType`, `entityId`, `oldValue`, `newValue`, `adminId`.

**NFR-04 — PDF invoices:** Invoice PDF generation uses `pdfkit`. Neither `pdfkit` nor `pdf-lib` is listed in DOC11 for Sprint 3. `pdfkit` is chosen because: (1) the generation prompt §Section 10 uses pdfkit as the primary example throughout, (2) the original tasks.md T-01 already specified `npm install pdfkit`, (3) pdfkit has a simpler streaming API for server-side PDF generation. `@types/pdfkit` must also be added as a dev dependency.
[Fix A11: explicit choice made per generation prompt §Section 1 instruction]

**NFR-05 — No schema migrations:** All 29 models exist. Sprint 3 adds no new Prisma models or migrations.

**NFR-06 — Env vars:** All required payment env vars (`STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`) are already defined in `.env.example`. No new env vars are needed.

---

## 4. Out of Scope for Sprint 3

- Referral system (Sprint 6)
- Custom domain management (Sprint 5)
- Project builder (Sprint 4)
- Coupon/discount codes
- Crypto payment gateway (shown in Stitch designs but not in DOC7 or DOC12)
- Team/seat-based billing
