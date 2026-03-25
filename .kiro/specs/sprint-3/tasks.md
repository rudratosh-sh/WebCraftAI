# Sprint 3 — Plans, Billing & Subscriptions
## Tasks

**Sprint scope:** Modules 1.3.1 – 1.3.6
**Source:** DOC12 §1.3.1–1.3.6, design.md, requirements.md
**Fixes applied:** A1 A2 A3 A4 A5 A6 A7 A8 A9 A10 A11 Extra-1 Extra-2 Extra-3

Tasks are ordered by dependency per the Sprint 3 generation prompt §"Task Ordering Rules".
Complete each task fully before starting the next.

---

- [x] T-01 Install dependencies + register routes in index.ts
- [x] T-02 Gateway interface + PluginManager
- [x] T-03 Admin Plans API
- [x] T-04 Admin Plans UI page
- [x] T-05 Plugin System API
- [x] T-06 Admin Plugins UI page
- [x] T-07 Stripe gateway class + Stripe webhook
- [x] T-08 Billing API endpoints
- [x] T-09 Billing dashboard page (/dashboard/settings/billing)
- [x] T-10 Plans page (/dashboard/plans)
- [x] T-11 PayPal gateway class + PayPal webhook
- [x] T-12 PayPal billing endpoints
- [x] T-13 Bank transfer gateway class
- [x] T-14 Bank transfer billing endpoints
- [x] T-15 Admin subscriptions UI page
- [x] T-16 Admin transactions UI + approve/reject
- [x] T-17 planEnforcement middleware + credits middleware
- [x] T-18 resetBuildCreditsJob + manageSubscriptionsJob
- [x] T-19 Invoice PDF download
- [x] T-20 Sprint 1 & 2 Regression Check

---

## T-01 — Install dependencies + register routes in index.ts

**Module:** 1.3.2, 1.3.3
**Depends on:** nothing
**Ref:** DOC1 (env vars), DOC11 (file structure), design.md §9

### IMPLEMENT

- Install required packages:
  ```bash
  # apps/api/
  pnpm add stripe @paypal/checkout-server-sdk pdfkit
  pnpm add -D @types/pdfkit

  # apps/web/
  pnpm add @stripe/stripe-js
  ```
- In `apps/api/src/index.ts`, register the following routes and handlers BEFORE the catch-all error handler:
  ```typescript
  // Stripe webhook — raw body MUST be registered BEFORE express.json() middleware
  app.post('/api/v1/webhooks/stripe', express.raw({ type: 'application/json' }), stripeWebhookHandler);
  app.post('/api/v1/webhooks/paypal', express.json(), paypalWebhookHandler);

  // Billing routes (authenticated)
  app.use('/api/v1/billing', authMiddleware, billingRouter);

  // Public plans endpoint (no auth)
  app.use('/api/v1/plans', plansRouter);
  ```
- Add all Sprint 3 admin route groups to the existing `adminRouter` in `admin.routes.ts`:
  `/admin/plans`, `/admin/plugins`, `/admin/subscriptions`, `/admin/transactions`

**Note on method naming (Extra-3):** `createCheckoutSession()` is used throughout Sprint 3 spec per the generation prompt §4–6. DOC7 §7.2 uses `initPayment()` — this discrepancy is noted. `createCheckoutSession()` is the authoritative name for this sprint.

**Note on PluginManager path (Extra-2):** Per DOC12 §1.3.2 FILES and DOC7 §7.3, PluginManager lives at `apps/api/src/plugins/PluginManager.ts` — NOT `apps/api/src/lib/pluginManager.ts`. All imports must use the correct path.

### VERIFY

```bash
# Check packages are in package.json
grep -E '"stripe"|"@paypal/checkout-server-sdk"|"pdfkit"' apps/api/package.json
# EXPECTED: 3 matching lines

grep '"@stripe/stripe-js"' apps/web/package.json
# EXPECTED: 1 matching line

# Check Stripe raw body route is registered BEFORE express.json()
grep -n "webhooks/stripe\|express.json()" apps/api/src/index.ts | head -10
# EXPECTED: webhooks/stripe line number is LOWER than express.json() line number

# Check billing routes are registered
grep "api/v1/billing\|api/v1/plans" apps/api/src/index.ts
# EXPECTED: 2 matching lines

# Build check — no TypeScript errors
pnpm turbo build 2>&1 | tail -5
# EXPECTED: exit code 0
```

### DONE WHEN
1. `stripe`, `@paypal/checkout-server-sdk`, `pdfkit` in `apps/api/package.json`
2. `@stripe/stripe-js` in `apps/web/package.json`
3. Stripe webhook route registered BEFORE `express.json()` in `index.ts`
4. Billing routes and admin route groups registered in `index.ts`
5. `pnpm turbo build` exits with code 0

---

## T-02 — Gateway interface + PluginManager

**Module:** 1.3.2
**Depends on:** T-01
**Ref:** DOC7 §7.1 (interface), DOC7 §7.3 (PluginManager), DOC12 §1.3.2

### IMPLEMENT

- Create `apps/api/src/plugins/base/paymentGateway.interface.ts`:
  ```typescript
  export interface CheckoutParams {
    userId: number;
    planId: number;
    price: number;
    billingPeriod: string;
    successUrl: string;   // constructed from APP_URL env var
    cancelUrl: string;    // constructed from APP_URL env var
    metadata?: Record<string, string>;
  }

  export interface CheckoutResult {
    url: string;
    sessionId: string;
  }

  export interface WebhookEvent {
    type: 'subscription.activated' | 'subscription.cancelled' | 'payment.completed' | 'payment.failed';
    externalSubscriptionId?: string;
    externalTransactionId?: string;
    userId?: number;
    amount?: number;
    currency?: string;
    metadata?: Record<string, unknown>;
  }

  export interface PaymentGatewayPlugin {
    readonly slug: string;
    createCheckoutSession(params: CheckoutParams): Promise<CheckoutResult>;
    handleWebhook(rawBody: Buffer, signature: string): Promise<WebhookEvent>;
    cancelSubscription(externalSubscriptionId: string): Promise<void>;
    getSubscription(externalSubscriptionId: string): Promise<{ status: string; endsAt?: Date }>;
  }
  ```

- Create `apps/api/src/plugins/PluginManager.ts` (DOC12 §1.3.2 — NOT in lib/):
  ```typescript
  class PluginManager {
    private gateways = new Map<string, PaymentGatewayPlugin>();
    async loadActivePlugins(): Promise<void>
    getGateway(slug: string): PaymentGatewayPlugin  // throws if not found/inactive
    getActiveGateways(): PaymentGatewayPlugin[]
  }
  export const pluginManager = new PluginManager();
  ```
  - `loadActivePlugins()` queries `Plugin` table for `status='active' AND type='payment_gateway'`
  - Resolves `Plugin.class` to file path under `apps/api/src/plugins/`
  - Decrypts `Plugin.config` using `decrypt()` from existing `encryption.ts` before instantiation

- In `apps/api/src/index.ts`: call `await pluginManager.loadActivePlugins()` after DB connection is confirmed

### VERIFY

```bash
# Check files exist at correct paths (Extra-2 fix)
ls apps/api/src/plugins/base/paymentGateway.interface.ts \
   apps/api/src/plugins/PluginManager.ts
# EXPECTED: both paths listed, zero "No such file" lines

# Confirm PluginManager is NOT in lib/ (Extra-2 — wrong path guard)
ls apps/api/src/lib/pluginManager.ts 2>&1
# EXPECTED: "No such file or directory"

# Check PluginManager queries correct DB fields
grep "status.*active.*payment_gateway\|payment_gateway.*status.*active" \
  apps/api/src/plugins/PluginManager.ts
# EXPECTED: 1 matching line

# Check decrypt import is from encryption.ts
grep "import.*decrypt.*encryption" apps/api/src/plugins/PluginManager.ts
# EXPECTED: 1 matching line

# Check index.ts calls loadActivePlugins
grep "loadActivePlugins" apps/api/src/index.ts
# EXPECTED: 1 matching line
```

### DONE WHEN
1. `apps/api/src/plugins/base/paymentGateway.interface.ts` exists with all 4 interface types
2. `apps/api/src/plugins/PluginManager.ts` exists (NOT in `lib/`)
3. `loadActivePlugins()` queries `Plugin` table for `status='active'` AND `type='payment_gateway'`
4. Plugin config is decrypted via `encryption.ts` before instantiation
5. `pluginManager.getGateway('nonexistent')` throws a typed error
6. `index.ts` calls `loadActivePlugins()` after DB connection

---

## T-03 — Admin Plans API

**Module:** 1.3.1
**Depends on:** T-02
**Ref:** DOC3 Group 14, DOC12 §1.3.1, design.md §3.3

### IMPLEMENT

- Create `apps/api/src/controllers/admin/plans.controller.ts` with handlers:
  `getPlans`, `createPlan`, `updatePlan`, `deletePlan`, `reorderPlans`, `assignTemplate`, `removeTemplate`
- Create `apps/api/src/services/plan.service.ts` with business logic:
  - Validate `slug` uniqueness on create/update
  - Check for active subscriptions before delete — return `plan/has_active_subscriptions` if any exist
  - Bulk `sortOrder` update for reorder
- Modify `apps/api/src/routes/admin.routes.ts` — add plan endpoints per design.md §3.3

Field names must match DOC2 Plan model exactly: `price`, `billingPeriod`, `monthlyBuildCredits`, `sortOrder`, `features` (as `string[]`).

### VERIFY

```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \
  | jq -r '.data.accessToken')

# List plans
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:4000/api/v1/admin/plans | jq '.data | length'
# EXPECTED: number >= 0 (seeded plans if any)

# Create a plan
curl -s -X POST http://localhost:4000/api/v1/admin/plans \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Audit Plan","slug":"audit-plan","price":9.99,"billingPeriod":"monthly","monthlyBuildCredits":50,"isActive":true,"sortOrder":99}' \
  | jq '.data.slug'
# EXPECTED: "audit-plan"

# Verify in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT name, slug, price, \"billingPeriod\", \"monthlyBuildCredits\" FROM plans WHERE slug='audit-plan';"
# EXPECTED: 1 row — name=Audit Plan, slug=audit-plan, price=9.99

# Duplicate slug returns error
curl -s -X POST http://localhost:4000/api/v1/admin/plans \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Dup","slug":"audit-plan","price":1,"billingPeriod":"monthly","monthlyBuildCredits":1,"isActive":true,"sortOrder":100}' \
  | jq '.error.code'
# EXPECTED: "plan/slug-taken"

# Reorder
PLAN_ID=$(psql -h localhost -U webswiftai -d webswiftai_dev -t \
  -c "SELECT id FROM plans WHERE slug='audit-plan';")
curl -s -X PUT http://localhost:4000/api/v1/admin/plans/reorder \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "[{\"id\":\"$PLAN_ID\",\"sortOrder\":5}]" | jq '.success'
# EXPECTED: true

# Delete plan (no subscribers) returns 204
curl -s -o /dev/null -w "%{http_code}" -X DELETE \
  http://localhost:4000/api/v1/admin/plans/$PLAN_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# EXPECTED: 204
```

### DONE WHEN
1. `GET /api/v1/admin/plans` returns plans ordered by `sortOrder` ascending
2. `POST /api/v1/admin/plans` creates plan with correct DOC2 field names
3. `POST /api/v1/admin/plans` with duplicate slug returns `plan/slug-taken`
4. `DELETE /api/v1/admin/plans/:id` with active subscribers returns `plan/has_active_subscriptions`
5. `PUT /api/v1/admin/plans/reorder` bulk-updates `sortOrder` values
6. `POST /api/v1/admin/plans/:id/templates` creates a `PlanTemplate` record

---

## T-04 — Admin Plans UI page

**Module:** 1.3.1
**Depends on:** T-03
**Ref:** DOC14 Page 21, Stitch `admin_plans/screen.png` + `admin_plans/code.html`, DOC13 §5.2

### IMPLEMENT

- Create `apps/web/app/admin/plans/page.tsx`
- Create `apps/web/components/admin/billing/AdminPlanCard.tsx` — draggable plan card
- Create `apps/web/components/admin/billing/PlanFormModal.tsx` — create/edit plan modal

Features:
- 3-column card grid with drag-to-reorder (use `@dnd-kit/core` or HTML5 drag API)
- "Most Popular" card: `border-2 border-[var(--brand-primary)]` wrapper, `scale-105` transform
- Edit/Delete icon buttons per card
- "Add plan" button → PlanFormModal
- Bottom stats row: Plan Adoption %, Avg Revenue/User, Active Subscriptions count
- "Save Order" button appears after drag, calls `PUT /api/v1/admin/plans/reorder`

Form fields in PlanFormModal: `name`, `slug` (auto-generated from name), `price`, `billingPeriod` (select), `monthlyBuildCredits`, `maxProjects`, `features` (tag input for `string[]`), `isActive`, `isPopular`, `sortOrder`.

Visual reference: match `admin_plans/screen.png` exactly for layout, badge placement, and card structure.

### VERIFY

Browser steps:
1. Navigate to `/admin/plans` — page loads without error, plan cards visible
2. Click "Add plan" — PlanFormModal opens with empty fields
3. Fill form: name="UI Test", slug auto-fills as "ui-test" — click Save
4. New card appears in grid — verify in DB:
   ```bash
   psql -h localhost -U webswiftai -d webswiftai_dev \
     -c "SELECT name, slug FROM plans WHERE slug='ui-test';"
   # EXPECTED: 1 row
   ```
5. Click Edit on a card — modal pre-fills with existing plan data
6. Drag a card to new position — "Save Order" button appears
7. Click "Save Order" — cards stay in new order on refresh
8. Click Delete — confirmation dialog appears; confirm — card disappears
9. Compare layout against `admin_plans/screen.png` — card structure, badges, stats row match

### DONE WHEN
1. Plans page loads and displays plan cards from API
2. "Add plan" modal creates plan via `POST /api/v1/admin/plans`
3. Edit modal pre-fills with existing plan data
4. Delete shows confirmation, calls `DELETE /api/v1/admin/plans/:id`
5. Drag-to-reorder updates card positions visually
6. "Save Order" calls `PUT /api/v1/admin/plans/reorder`
7. Visual layout matches `admin_plans/screen.png`

---

## T-05 — Plugin System API

**Module:** 1.3.2
**Depends on:** T-02
**Ref:** DOC3 Group 17, DOC12 §1.3.2, DOC7 §7.3, design.md §3.3

### IMPLEMENT

- Create `apps/api/src/controllers/admin/plugins.controller.ts` with handlers:
  `getPlugins`, `savePluginConfig`, `togglePlugin`
- Modify `apps/api/src/routes/admin.routes.ts` — add plugin endpoints

**CRITICAL (Extra-1 fix):** Plugin endpoints use `:slug` NOT `:id` per DOC3 Group 17 and DOC12 §1.3.2:
```
GET  /api/v1/admin/plugins
PUT  /api/v1/admin/plugins/:slug/config
PUT  /api/v1/admin/plugins/:slug/toggle
```

Config save rules:
- Sensitive fields (marked `sensitive: true` in `metadata.configSchema`) are encrypted with AES-256-GCM via existing `encryption.ts` before writing to `Plugin.config`
- GET response masks sensitive fields as `'****'`

Toggle rules:
- Cannot activate if any required config field is empty → return `plugin/config-incomplete`
- After successful toggle or config save: call `pluginManager.loadActivePlugins()` to hot-reload

### VERIFY

```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \
  | jq -r '.data.accessToken')

# List plugins — all 3 seeded
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:4000/api/v1/admin/plugins | jq '[.data[].slug]'
# EXPECTED: ["stripe","paypal","bank_transfer"] (or equivalent)

# Save Stripe config
curl -s -X PUT http://localhost:4000/api/v1/admin/plugins/stripe/config \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"publishableKey":"pk_test_xxx","secretKey":"sk_test_xxx","webhookSecret":"whsec_xxx"}' \
  | jq '.success'
# EXPECTED: true

# Config stored encrypted in DB — must NOT be plain text
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT config FROM plugins WHERE slug='stripe';"
# EXPECTED: config value is an encrypted ciphertext string, NOT readable JSON

# GET response masks sensitive fields
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:4000/api/v1/admin/plugins | jq '.data[] | select(.slug=="stripe") | .config.secretKey'
# EXPECTED: "****"

# Activate without config returns 400
curl -s -X PUT http://localhost:4000/api/v1/admin/plugins/paypal/toggle \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active":true}' | jq '.error.code'
# EXPECTED: "plugin/config-incomplete"

# Activate Stripe (config already saved)
curl -s -X PUT http://localhost:4000/api/v1/admin/plugins/stripe/toggle \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active":true}' | jq '.success'
# EXPECTED: true

# Verify active in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT slug, status FROM plugins WHERE slug='stripe';"
# EXPECTED: status=active
```

### DONE WHEN
1. `GET /api/v1/admin/plugins` returns all 3 seeded plugins with sensitive fields masked as `'****'`
2. `PUT /api/v1/admin/plugins/:slug/config` encrypts and saves config (`:slug` not `:id`)
3. Config stored as encrypted ciphertext in DB — not plain text
4. `PUT /api/v1/admin/plugins/:slug/toggle` with `active:true` and no config returns `plugin/config-incomplete`
5. `PUT /api/v1/admin/plugins/:slug/toggle` with config present sets `Plugin.status = 'active'`
6. PluginManager hot-reloads after config/toggle change

---

## T-06 — Admin Plugins UI page

**Module:** 1.3.2
**Depends on:** T-05
**Ref:** DOC14 Page 26, Stitch `admin_plugins/screen.png` + `admin_plugins/code.html`, DOC13 §4.7

### IMPLEMENT

- Create `apps/web/app/admin/plugins/page.tsx`
- Create `apps/web/components/admin/billing/PluginCard.tsx` — plugin card with toggle
- Create `apps/web/components/admin/billing/PluginConfigModal.tsx` — dynamic config form

Features:
- 3-column card grid: Stripe, PayPal, Bank Transfer
- Toggle switch calls `PUT /api/v1/admin/plugins/:slug/toggle`
- "Configure" button opens PluginConfigModal with fields from `metadata.configSchema`
- Modal renders fields dynamically: `type:"text"` → Input, `type:"password"` → Input type=password
- Modal shows webhook URL hint: `https://{domain}/api/v1/webhooks/{slug}`
- Status dot: emerald if configured, amber if not configured

Visual reference: match `admin_plugins/screen.png` for card layout and modal design.

### VERIFY

Browser steps:
1. Navigate to `/admin/plugins` — 3 cards visible (Stripe, PayPal, Bank Transfer)
2. Click "Configure" on Stripe — modal opens with publishableKey, secretKey, webhookSecret fields
3. secretKey field is type=password (masked input)
4. Webhook URL hint shows correct URL
5. Fill in test credentials, click Save — success toast
6. Open modal again — secretKey shows `****` (already configured, sensitive masked)
7. Toggle Stripe active — toggle flips to active state
8. Toggle PayPal without configuring it — error: "Plugin config incomplete"
9. Compare layout against `admin_plugins/screen.png`

### DONE WHEN
1. Plugins page loads and shows all 3 payment gateway plugin cards
2. Toggle switch activates/deactivates via `PUT /api/v1/admin/plugins/:slug/toggle`
3. Config modal renders correct fields per `metadata.configSchema`
4. Saving config calls `PUT /api/v1/admin/plugins/:slug/config`
5. Sensitive fields show `****` when already configured
6. Visual layout matches `admin_plugins/screen.png`

---

## T-07 — Stripe gateway class + Stripe webhook

**Module:** 1.3.3
**Depends on:** T-02
**Ref:** DOC7 §7.2 (Stripe), DOC12 §1.3.3, design.md §5

### IMPLEMENT

- Create `apps/api/src/plugins/gateways/stripe/stripe.plugin.ts` implementing `PaymentGatewayPlugin`:
  - Constructor receives decrypted config: `{ publishableKey, secretKey, webhookSecret }`
  - `createCheckoutSession`: creates Stripe Checkout Session with `mode: 'subscription'`.
    `success_url` and `cancel_url` constructed from `process.env.APP_URL` — NOT separate env vars.
    If `user.stripeCustomerId` is null, create Stripe customer and save to User record.
  - `handleWebhook(rawBody, signature)`: calls `stripe.webhooks.constructEvent(rawBody, sig, webhookSecret)`.
    Maps Stripe events to `WebhookEvent` type. Throws on invalid signature.
  - `cancelSubscription`: calls `stripe.subscriptions.cancel(externalSubscriptionId)`
  - `getSubscription`: calls `stripe.subscriptions.retrieve(externalSubscriptionId)`

- Create `apps/api/src/controllers/webhooks.controller.ts` with `stripeWebhookHandler`:
  - Handles: `checkout.session.completed`, `customer.subscription.updated`,
    `customer.subscription.deleted`, `invoice.payment_failed`
  - Idempotency: check `externalTransactionId` uniqueness before processing
  - Returns 200 for all unhandled events (never 400 for unknown events — avoids retry storms)
  - Returns 400 ONLY for invalid signature

Stripe Customer Portal: add `createPortalSession(stripeCustomerId)` method to `stripe.plugin.ts`
or a separate `portal.service.ts`. Endpoint `POST /api/v1/billing/portal` is implemented in T-08.

### VERIFY

```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \
  | jq -r '.data.accessToken')

# Ensure Stripe plugin is active (configure + toggle if needed from T-05/T-06)
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT slug, status FROM plugins WHERE slug='stripe';"
# EXPECTED: status=active

# Test webhook with invalid signature returns 400
curl -s -o /dev/null -w "%{http_code}" \
  -X POST http://localhost:4000/api/v1/webhooks/stripe \
  -H "Content-Type: application/json" \
  -H "Stripe-Signature: invalid_sig" \
  -d '{"type":"test"}'
# EXPECTED: 400

# Test webhook with unknown event type returns 200 (not 400)
# Use Stripe CLI: stripe trigger customer.created
# EXPECTED: 200 response, no error in API logs

# Verify raw body middleware is in place (not parsed JSON)
grep "express.raw" apps/api/src/index.ts
# EXPECTED: 1 line with express.raw({ type: 'application/json' }) for /webhooks/stripe

# File exists at correct path
ls apps/api/src/plugins/gateways/stripe/stripe.plugin.ts
# EXPECTED: file listed
```

### DONE WHEN
1. `apps/api/src/plugins/gateways/stripe/stripe.plugin.ts` exists and implements `PaymentGatewayPlugin`
2. `handleWebhook` throws on invalid signature
3. `handleWebhook` returns 200 for unknown Stripe events
4. `checkout.session.completed` handler calls `activateSubscription()`
5. Stripe webhook route uses `express.raw()` — raw body preserved for signature validation
6. `customer.subscription.deleted` sets subscription `status = 'cancelled'`
7. Duplicate `externalTransactionId` events are acknowledged (200) but not re-processed

---

## T-08 — Billing API endpoints

**Module:** 1.3.3
**Depends on:** T-07
**Ref:** DOC3 Group 9, DOC12 §1.3.3, design.md §3.2

### IMPLEMENT

- Create `apps/api/src/services/billing.service.ts`:
  - `createCheckout(userId, planId, gateway)` — validates plan, loads plugin, calls `createCheckoutSession()`, creates pending Subscription
  - `cancelSubscription(userId)` — sets `cancelAtPeriodEnd = true`
  - `getMySubscription(userId)` — returns active subscription with plan details

- Create `apps/api/src/services/subscription.service.ts`:
  - `activateSubscription(externalSubscriptionId, externalTransactionId)` — Prisma transaction:
    sets `Subscription.status = 'active'`, `User.planId`, `User.buildCredits = plan.monthlyBuildCredits`, creates Transaction
  - `expireSubscription(subscriptionId)` — sets `status = 'expired'`, downgrades user to free plan

- Create `apps/api/src/controllers/billing.controller.ts` — handlers for all billing routes
- Create `apps/api/src/routes/billing.routes.ts` — all billing routes per design.md §3.2

**Full billing route list (A7 fix — portal endpoint included):**
```
GET  /api/v1/plans                         — public, no auth
GET  /api/v1/billing/subscription          — auth
POST /api/v1/billing/subscribe             — auth, body: { planId, gateway }
POST /api/v1/billing/cancel                — auth
POST /api/v1/billing/portal                — auth, Stripe only (A7)
GET  /api/v1/billing/invoice/:transactionId — auth, user-scoped (implemented in T-19)
```

**`POST /api/v1/billing/portal` (A7):**
- Calls `stripe.plugin.createPortalSession(user.stripeCustomerId)`
- Returns `{ portalUrl: string }`
- Returns 400 if user has no `stripeCustomerId`
- Returns 400 if Stripe plugin is not active

**`GET /api/v1/projects/:id/build-credits` (A8):**
- Returns `{ remaining: number, total: number, usingOwnKey: boolean, selectedModelCost: number }`
- Source: DOC3 Group 9 — first testable in Sprint 3 as billing prerequisite for Sprint 4
- Add to billing routes or project routes — confirm path against DOC11

`successUrl` and `cancelUrl` are built from `process.env.APP_URL`:
```typescript
successUrl: `${process.env.APP_URL}/dashboard/billing?success=true`
cancelUrl:  `${process.env.APP_URL}/dashboard/billing?cancelled=true`
```

### VERIFY

```bash
USER_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@webswiftai.local","password":"user123!"}' \
  | jq -r '.data.accessToken')

# Public plans endpoint — no auth required
curl -s http://localhost:4000/api/v1/plans | jq '.data | length'
# EXPECTED: number > 0 (seeded active plans)

# Get subscription — user with no subscription
curl -s -H "Authorization: Bearer $USER_TOKEN" \
  http://localhost:4000/api/v1/billing/subscription | jq '.data.subscription'
# EXPECTED: null

# Subscribe with inactive plugin returns 400
curl -s -X POST http://localhost:4000/api/v1/billing/subscribe \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"planId":"nonexistent-id","gateway":"stripe"}' | jq '.error.code'
# EXPECTED: "plan/not-found" or "plan/not-active"

# Subscribe with active Stripe — returns checkoutUrl
PLAN_ID=$(curl -s http://localhost:4000/api/v1/plans | jq -r '.data[0].id')
curl -s -X POST http://localhost:4000/api/v1/billing/subscribe \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"planId\":\"$PLAN_ID\",\"gateway\":\"stripe\"}" | jq '.data.checkoutUrl'
# EXPECTED: URL starting with "https://checkout.stripe.com"

# Verify pending subscription in DB
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT status, \"externalSubscriptionId\" FROM subscriptions ORDER BY \"createdAt\" DESC LIMIT 1;"
# EXPECTED: status=pending

# Portal endpoint
curl -s -o /dev/null -w "%{http_code}" \
  -X POST http://localhost:4000/api/v1/billing/portal \
  -H "Authorization: Bearer $USER_TOKEN"
# EXPECTED: 400 (user has no stripeCustomerId yet — correct behavior)

# Build credits endpoint (A8)
curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer $USER_TOKEN" \
  http://localhost:4000/api/v1/projects/nonexistent/build-credits
# EXPECTED: 404 (project not found — endpoint exists and responds)
```

### DONE WHEN
1. `GET /api/v1/plans` returns active plans without authentication
2. `POST /api/v1/billing/subscribe` returns `{ checkoutUrl, subscriptionId }` with active Stripe
3. `POST /api/v1/billing/subscribe` with inactive plugin returns 400
4. `GET /api/v1/billing/subscription` returns subscription or `null`
5. `POST /api/v1/billing/cancel` sets `cancelAtPeriodEnd = true`
6. `POST /api/v1/billing/portal` endpoint exists and returns 400 when no `stripeCustomerId`
7. `GET /api/v1/projects/:id/build-credits` endpoint exists and returns correct shape
8. `successUrl` and `cancelUrl` use `APP_URL` env var, not separate Stripe env vars

---

## T-09 — Billing dashboard page (/dashboard/settings/billing)

**Module:** 1.3.3
**Depends on:** T-08
**Ref:** DOC14 Page 25, Stitch `billing/screen.png` + `billing/code.html`, DOC13 §5.3

### IMPLEMENT

- Create `apps/web/app/dashboard/settings/billing/page.tsx`
- Create `apps/web/components/billing/BillingDashboard.tsx` — current plan + transaction history
- Create `apps/web/components/billing/TransactionTable.tsx` — user transaction history table
- `apps/web/components/billing/PaymentMethodSelector.tsx` — gateway selector (DOC11 name, replaces GatewaySelector.tsx per DOC11 §D.13)

**Note (A9 fix):** DOC11 §D.13 names this component `PaymentMethodSelector.tsx`, not `GatewaySelector.tsx`.
The credits usage bar is rendered inline within `BillingDashboard.tsx` — there is no separate `CreditDisplay.tsx`
in Sprint 3 (DOC11 places `CreditDisplay.tsx` in Sprint 4 builder components).

Layout (Stitch `billing/screen.png`):
- Asymmetric grid: 8/12 cols current plan card, 4/12 payment method + promo
- Current plan card: plan name, billing period, renewal date, price, credits bar (gradient), "Change Plan" + "Buy Add-ons" buttons
- Transaction history table: Date, Description (plan + invoice number), Amount, Status (Paid badge), Download invoice (hover-reveal)
- "Load More" pagination at table bottom

### VERIFY

Browser steps:
1. Navigate to `/dashboard/settings/billing` — page loads without error
2. Current plan card shows plan name, billing period, credits bar
3. Credits bar is proportional to `user.buildCredits / plan.monthlyBuildCredits`
4. Transaction table loads (empty state if no transactions — verify empty state is handled)
5. "Download invoice" icon visible on hover for completed transactions
6. Compare layout against `billing/screen.png` — grid proportions and card structure match

### DONE WHEN
1. Billing dashboard page loads at `/dashboard/settings/billing`
2. Current subscription details displayed (or free plan fallback)
3. Credits usage bar reflects correct ratio
4. Transaction history table renders with correct columns
5. Visual layout matches `billing/screen.png`

---

## T-10 — Plans page (/dashboard/plans)

**Module:** 1.3.3
**Depends on:** T-08
**Ref:** DOC14 Page 13, Stitch `plans/screen.png` + `plans/code.html`, DOC13

### IMPLEMENT

- Create `apps/web/app/dashboard/plans/page.tsx`
- Create `apps/web/components/billing/PlanCard.tsx` — plan card (free/pro/business variants)
- Create `apps/web/components/billing/PaymentModal.tsx` — payment method + checkout modal

Layout (Stitch `plans/screen.png`):
- Centered header: "Choose a plan", subtitle, Monthly/Yearly toggle (visual only in Sprint 3)
- 3-column plan grid from `GET /api/v1/plans`
- Current plan: "Current Plan" button (outlined, disabled)
- Popular plan: `border-2 border-[var(--brand-primary)]`, "Most Popular" badge, "Get Pro" CTA
- CTA click → `PaymentModal`

PaymentModal:
- Shows `PaymentMethodSelector` if multiple gateways are active (DOC11: `PaymentMethodSelector.tsx`)
- If only one gateway active: skip selector, proceed directly
- Plan summary: selected plan name + price
- "Confirm Upgrade" → `POST /api/v1/billing/subscribe { planId, gateway }` → redirect to `checkoutUrl`
- "Cancel subscription" link → `POST /api/v1/billing/cancel` with confirmation dialog

### VERIFY

Browser steps:
1. Navigate to `/dashboard/plans` — plan cards load from API
2. Current plan shows "Current Plan" button (disabled, outlined)
3. Non-current plan shows "Get Pro" or "Subscribe" button
4. Clicking "Get Pro" opens PaymentModal
5. PaymentModal shows plan summary with correct name + price
6. Clicking "Confirm Upgrade" calls `POST /api/v1/billing/subscribe` and redirects to Stripe checkout
7. Compare layout against `plans/screen.png`

### DONE WHEN
1. Plans page loads active plans from `GET /api/v1/plans`
2. Current plan visually indicated (disabled "Current Plan" button)
3. PaymentModal opens on CTA click
4. PaymentModal submits to correct endpoint and redirects to `checkoutUrl`
5. Visual layout matches `plans/screen.png`

---

## T-11 — PayPal gateway class + PayPal webhook

**Module:** 1.3.4
**Depends on:** T-02
**Ref:** DOC7 §7.2, §7.4, DOC12 §1.3.4, design.md §4

### IMPLEMENT

- Create `apps/api/src/plugins/gateways/paypal/paypal.plugin.ts` implementing `PaymentGatewayPlugin`:
  - Uses `@paypal/checkout-server-sdk` (DOC7 §7.4)
  - Constructor receives: `{ client_id, client_secret, mode }` — mode is `'sandbox'` or `'live'`

  **PayPal API base URL (A10 fix — Self-Check H):**
  ```typescript
  const BASE_URL = config.mode === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';
  ```

  - `createCheckoutSession`: creates PayPal order via Orders API v2 (intent: CAPTURE), returns `{ url: approveUrl, sessionId: orderId }`
  - `handleWebhook`: verifies PayPal webhook signature using PayPal's `verify-webhook-signature` REST API.
    Required headers: `PAYPAL-AUTH-ALGO`, `PAYPAL-CERT-URL`, `PAYPAL-TRANSMISSION-ID`, `PAYPAL-TRANSMISSION-SIG`, `PAYPAL-TRANSMISSION-TIME`.
    Maps: `BILLING.SUBSCRIPTION.ACTIVATED` → `subscription.activated`, `BILLING.SUBSCRIPTION.CANCELLED` → `subscription.cancelled`, `PAYMENT.SALE.COMPLETED` → `payment.completed`
  - `cancelSubscription`: calls PayPal Subscriptions API cancel endpoint
  - `getSubscription`: fetches PayPal subscription status

- Add `paypalWebhookHandler` to `apps/api/src/controllers/webhooks.controller.ts`

### VERIFY

```bash
# File exists
ls apps/api/src/plugins/gateways/paypal/paypal.plugin.ts
# EXPECTED: file listed

# Sandbox URL is in the code
grep "api-m.sandbox.paypal.com" apps/api/src/plugins/gateways/paypal/paypal.plugin.ts
# EXPECTED: 1 matching line

# Live URL is in the code
grep "api-m.paypal.com" apps/api/src/plugins/gateways/paypal/paypal.plugin.ts
# EXPECTED: at least 1 matching line

# Event mapping
grep "BILLING.SUBSCRIPTION.ACTIVATED\|subscription.activated" \
  apps/api/src/plugins/gateways/paypal/paypal.plugin.ts
# EXPECTED: 1 matching line

# Webhook handler registered
grep "webhooks/paypal" apps/api/src/index.ts
# EXPECTED: 1 matching line

# Test webhook with tampered payload (sandbox credentials configured)
curl -s -o /dev/null -w "%{http_code}" \
  -X POST http://localhost:4000/api/v1/webhooks/paypal \
  -H "Content-Type: application/json" \
  -d '{"event_type":"BILLING.SUBSCRIPTION.ACTIVATED","resource":{}}'
# EXPECTED: 400 (missing required PayPal signature headers)
```

### DONE WHEN
1. `apps/api/src/plugins/gateways/paypal/paypal.plugin.ts` exists and implements `PaymentGatewayPlugin`
2. `PAYPAL_MODE=sandbox` → `https://api-m.sandbox.paypal.com`; `live` → `https://api-m.paypal.com`
3. `handleWebhook` maps `BILLING.SUBSCRIPTION.ACTIVATED` to `WebhookEvent { type: 'subscription.activated' }`
4. Webhook handler rejects requests missing PayPal signature headers with 400
5. PayPal webhook handler registered in `index.ts`

---

## T-12 — PayPal billing endpoints

**Module:** 1.3.4
**Depends on:** T-11, T-08
**Ref:** DOC3 Group 9, DOC12 §1.3.4

### IMPLEMENT

Add PayPal-specific endpoints to `billing.routes.ts` and `billing.controller.ts`:

```
POST /api/v1/billing/paypal/create-order   — body: { planId }
POST /api/v1/billing/paypal/capture-order  — body: { orderId }
```

- `create-order`: loads PayPal plugin, calls `createCheckoutSession()`, creates pending Subscription, returns `{ orderId, approveUrl }`
- `capture-order`: captures PayPal order, on success calls `activateSubscription()`, returns `{ success: true, subscriptionId }`

Requires `PAYPAL_MODE=sandbox` in `.env` for test flow.

### VERIFY

```bash
USER_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@webswiftai.local","password":"user123!"}' \
  | jq -r '.data.accessToken')

# Create PayPal order (PayPal plugin must be active with sandbox credentials)
PLAN_ID=$(curl -s http://localhost:4000/api/v1/plans | jq -r '.data[0].id')
curl -s -X POST http://localhost:4000/api/v1/billing/paypal/create-order \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"planId\":\"$PLAN_ID\"}" | jq '{orderId: .data.orderId, approveUrl: .data.approveUrl}'
# EXPECTED: { orderId: "...", approveUrl: "https://www.sandbox.paypal.com/..." }

# Verify pending subscription created
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT status, \"paymentMethod\" FROM subscriptions ORDER BY \"createdAt\" DESC LIMIT 1;"
# EXPECTED: status=pending, paymentMethod=paypal

# Inactive PayPal plugin returns 400
curl -s -X POST http://localhost:4000/api/v1/billing/paypal/create-order \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"planId":"any"}' | jq '.error.code'
# EXPECTED: "plugin/not-active" (only when PayPal is inactive)
```

### DONE WHEN
1. `POST /api/v1/billing/paypal/create-order` returns `{ orderId, approveUrl }`
2. `approveUrl` starts with `https://www.sandbox.paypal.com` in sandbox mode
3. Inactive PayPal plugin returns 400
4. `POST /api/v1/billing/paypal/capture-order` calls `activateSubscription()` on success
5. `PAYPAL_MODE=sandbox` in `.env.example`

---

## T-13 — Bank transfer gateway class

**Module:** 1.3.5
**Depends on:** T-02
**Ref:** DOC7 §7.5, DOC12 §1.3.5, design.md §4, requirements.md FR-1.3.5

### IMPLEMENT

- Create `apps/api/src/plugins/gateways/bank-transfer/bankTransfer.plugin.ts` implementing `PaymentGatewayPlugin`:
  - No external SDK
  - Constructor receives: `{ bank_name, account_number, instructions }`
  - `createCheckoutSession`: generates unique reference code per requirements.md Criterion 6.1:
    ```typescript
    // A5 fix — correct format per prompt §Section 7 and requirements.md FR-1.3.5
    const reference = `WSA-${format(new Date(), 'yyyyMMdd')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    ```
    Returns `{ url: '/dashboard/billing/bank-transfer', sessionId: reference }`
  - `handleWebhook`: no-op — bank transfers are approved manually by admin. Returns empty `WebhookEvent` without throwing.
  - `cancelSubscription`: no-op (manual process)
  - `getSubscription`: queries local DB for subscription status

### VERIFY

```bash
# File exists
ls apps/api/src/plugins/gateways/bank-transfer/bankTransfer.plugin.ts
# EXPECTED: file listed

# Reference format is WSA- not BT- (A5 fix verification)
grep "WSA-\|randomBytes" \
  apps/api/src/plugins/gateways/bank-transfer/bankTransfer.plugin.ts
# EXPECTED: 2 matching lines (WSA- prefix and crypto.randomBytes)

# Old format must NOT be present
grep "BT-" apps/api/src/plugins/gateways/bank-transfer/bankTransfer.plugin.ts
# EXPECTED: no output (0 matches)

# handleWebhook does not throw
# (unit test or manual TypeScript check — method returns empty WebhookEvent)
grep "handleWebhook" apps/api/src/plugins/gateways/bank-transfer/bankTransfer.plugin.ts
# EXPECTED: method is implemented (not undefined/throws)
```

### DONE WHEN
1. `bankTransfer.plugin.ts` exists and implements `PaymentGatewayPlugin`
2. Reference code format is `WSA-{YYYYMMDD}-{6charHex}` — NOT `BT-{userId}-{timestamp}`
3. Each call to `createCheckoutSession` produces a unique reference
4. `handleWebhook` returns an empty `WebhookEvent` without throwing
5. `cancelSubscription` is a no-op (does not throw)

---

## T-14 — Bank transfer billing endpoints

**Module:** 1.3.5
**Depends on:** T-13, T-08
**Ref:** DOC3 Group 9, DOC12 §1.3.5, requirements.md FR-1.3.5

### IMPLEMENT

Add bank transfer endpoints to `billing.routes.ts` and `billing.controller.ts`:

```
POST /api/v1/billing/bank-transfer/initiate  — auth, body: { planId }
```

- `initiate`: loads bank transfer plugin, calls `createCheckoutSession()`, creates Transaction with `status: 'pending'`
- Response: `{ transactionId, bankName, accountNumber, reference, instructions }`
- Instructions: template string from plugin config with `{amount}`, `{reference}`, `{planName}` substituted

Add approve/reject to `apps/api/src/controllers/admin/transactions.controller.ts`:
```
POST /api/v1/admin/transactions/:id/approve
POST /api/v1/admin/transactions/:id/reject
```
- `approve`: verifies `transaction.status === 'pending'`, calls `activateSubscription()`, logs to `AuditLog`. Returns 400 `billing/already-processed` if not pending.
- `reject`: sets `transaction.status = 'failed'`, linked subscription `status = 'cancelled'`, logs to `AuditLog`.

### VERIFY

```bash
USER_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@webswiftai.local","password":"user123!"}' \
  | jq -r '.data.accessToken')
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \
  | jq -r '.data.accessToken')

# Initiate bank transfer
PLAN_ID=$(curl -s http://localhost:4000/api/v1/plans | jq -r '.data[0].id')
RESPONSE=$(curl -s -X POST http://localhost:4000/api/v1/billing/bank-transfer/initiate \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"planId\":\"$PLAN_ID\"}")
echo $RESPONSE | jq '{ref: .data.reference, bank: .data.bankName}'
# EXPECTED: { ref: "WSA-YYYYMMDD-XXXXXX", bank: "<configured bank name>" }

# Verify reference format starts with WSA-
echo $RESPONSE | jq -r '.data.reference' | grep -E '^WSA-[0-9]{8}-[A-F0-9]{6}$'
# EXPECTED: reference string matching WSA-YYYYMMDD-XXXXXX pattern

TX_ID=$(echo $RESPONSE | jq -r '.data.transactionId')

# Transaction in DB with status=pending
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT status, \"paymentMethod\", metadata FROM transactions WHERE id='$TX_ID';"
# EXPECTED: status=pending, paymentMethod=bank_transfer

# Approve — activates subscription
curl -s -X POST http://localhost:4000/api/v1/admin/transactions/$TX_ID/approve \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.success'
# EXPECTED: true

# Transaction now completed
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT status FROM transactions WHERE id='$TX_ID';"
# EXPECTED: status=completed

# Double-approve returns 400 already-processed
curl -s -X POST http://localhost:4000/api/v1/admin/transactions/$TX_ID/approve \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.error.code'
# EXPECTED: "billing/already-processed"

# AuditLog entry created
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT action, \"entityType\" FROM audit_logs ORDER BY \"createdAt\" DESC LIMIT 1;"
# EXPECTED: action=approve, entityType=transaction
```

### DONE WHEN
1. `POST /api/v1/billing/bank-transfer/initiate` creates Transaction with `status: 'pending'`
2. Reference code matches `WSA-{YYYYMMDD}-{6charHex}` format
3. Response includes `bankName`, `accountNumber`, `reference`, `instructions`
4. `POST /api/v1/admin/transactions/:id/approve` activates the linked subscription
5. Double-approve returns 400 `billing/already-processed`
6. `POST /api/v1/admin/transactions/:id/reject` sets transaction and subscription to failed/cancelled
7. Both approve and reject create `AuditLog` entries

---

## T-15 — Admin subscriptions UI page

**Module:** 1.3.4
**Depends on:** T-08
**Ref:** DOC14 Page 21, Stitch `admin_subscriptions/screen.png` + `admin_subscriptions/code.html`

### IMPLEMENT

- Create `apps/web/app/admin/subscriptions/page.tsx`
- Create `apps/web/components/admin/billing/SubscriptionTable.tsx`
- Modify `apps/web/components/shared/AdminSidebar.tsx` — add Subscriptions nav item

Layout (Stitch `admin_subscriptions/screen.png`):
- Stats bento: MRR (3 cols), Active Subscribers (3 cols), Churn Rate (6 cols, primary-container bg)
- Filter bar: search input, status select (All/Active/Trialing/Past Due/Canceled), gateway select, Apply button
- Data table: User, Plan, Status, Gateway, Amount, Dates, Actions
- Row actions (hover reveal): Extend (`event_repeat` icon), Cancel (`cancel` icon), Add Note (`sticky_note_2` icon)
- Status badge colors: Active=emerald, Past Due=amber, Trialing=slate, Cancelled=rose
- Footer: Pending Expansions + Auto-Growth Engine cards

### VERIFY

Browser steps:
1. Navigate to `/admin/subscriptions` — page loads, stats bento visible
2. Table shows subscriptions with User, Plan, Status, Gateway columns
3. Filter by status=active — table updates
4. Search by user email — table filters
5. Hover on a row — Extend/Cancel/Note icons appear
6. Click Extend — date picker modal, confirm → calls `PUT /api/v1/admin/subscriptions/:id`
7. Click Cancel → calls `DELETE /api/v1/admin/subscriptions/:id` with confirmation
8. Compare layout against `admin_subscriptions/screen.png`

### DONE WHEN
1. Subscriptions page loads with paginated data
2. Filters (status, search) work correctly
3. Extend calls `PUT /api/v1/admin/subscriptions/:id` with new `endsAt`
4. Cancel calls `DELETE /api/v1/admin/subscriptions/:id`
5. Status badge colors match spec: Active=emerald, Past Due=amber, Trialing=slate, Cancelled=rose
6. Visual layout matches `admin_subscriptions/screen.png`

---

## T-16 — Admin transactions UI + approve/reject

**Module:** 1.3.5
**Depends on:** T-14
**Ref:** DOC14 Page 22, Stitch `admin_transactions/screen.png` + `admin_transactions/code.html`

### IMPLEMENT

- Create `apps/web/app/admin/transactions/page.tsx`
- Create `apps/web/components/admin/billing/TransactionAdminTable.tsx`
- Add admin API for listing transactions:
  - `GET /api/v1/admin/transactions` — paginated, filters: `status`, `paymentMethod`, `type`, `search`, `dateFrom`, `dateTo`
  - `GET /api/v1/admin/transactions/:id` — full detail with `metadata`
- Modify `apps/web/components/shared/AdminSidebar.tsx` — add Transactions nav item

Layout (Stitch `admin_transactions/screen.png`):
- Stats row: Monthly Revenue, Total Volume, Success Rate, Failed Charges
- Pending bank transfers banner (amber, left-border accent) — conditional, only when pending records exist
- Data table: User, Reference (`transactionId`), Description, Gateway, Amount, Status, Date, Actions
- Pending rows: Approve (emerald) + Reject (rose) buttons
- Completed rows: kebab menu
- Export CSV button in page header

### VERIFY

```bash
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \
  | jq -r '.data.accessToken')

# Transactions API
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:4000/api/v1/admin/transactions?page=1&perPage=10" | jq '{total: .total, count: (.data | length)}'
# EXPECTED: { total: N, count: N }

# Filter by status
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:4000/api/v1/admin/transactions?status=pending" | jq '.data[].status' | sort -u
# EXPECTED: "pending" only

# Filter by paymentMethod
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:4000/api/v1/admin/transactions?paymentMethod=bank_transfer" \
  | jq '.data[].paymentMethod' | sort -u
# EXPECTED: "bank_transfer" only
```

Browser steps:
1. Navigate to `/admin/transactions` — stats row visible, table loads
2. If pending bank transfer exists: amber banner appears with "Review Now" button
3. Pending row: Approve (green) + Reject (red) buttons visible
4. Click Approve — transaction status changes to completed, banner disappears if last pending
5. Export CSV button visible in header — click triggers file download
6. Compare layout against `admin_transactions/screen.png`

### DONE WHEN
1. `GET /api/v1/admin/transactions` returns paginated results with user details
2. Status and paymentMethod filters work correctly
3. Pending bank transfers amber banner renders conditionally
4. Approve/Reject buttons call correct endpoints
5. Export CSV button triggers download
6. Visual layout matches `admin_transactions/screen.png`

---

## T-17 — planEnforcement middleware + credits middleware

**Module:** 1.3.6
**Depends on:** T-03, T-08
**Ref:** DOC12 §1.3.6, design.md §7, requirements.md FR-1.3.6

### IMPLEMENT

- Create `apps/api/src/middleware/plan.middleware.ts` (DOC12 naming — NOT `planEnforcement.ts`):
  ```typescript
  // A3 fix — admin bypass is mandatory (generation prompt §Section 12 Code Integrity Rules)
  // A4 fix — 402 status code (generation prompt §Section 8, not 403)

  export const enforcePlanLimit = (resource: 'projects') => async (req, res, next) => {
    if (req.user?.role === 'admin') return next();  // A3: admin bypass
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { plan: true, _count: { select: { projects: { where: { deletedAt: null } } } } },
    });
    if (user.plan?.maxProjects !== null && user._count.projects >= (user.plan?.maxProjects ?? 0)) {
      return res.status(402).json({ error: 'project/plan_limit_reached', limit: user.plan?.maxProjects });
      //                   ^^^  A4 fix: 402 not 403
    }
    next();
  };

  export const requirePlanFeature = (feature: keyof Plan) => async (req, res, next) => {
    if (req.user?.role === 'admin') return next();  // A3: admin bypass
    const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { plan: true } });
    if (!user.plan?.[feature]) {
      return res.status(402).json({ error: 'plan/feature_not_available' });
      //                   ^^^  A4 fix: 402 not 403
    }
    next();
  };
  ```

- Create `apps/api/src/middleware/credits.middleware.ts`:
  ```typescript
  export const requireBuildCredits = async (req, res, next) => {
    if (req.user?.role === 'admin') return next();  // A3: admin bypass
    const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { plan: true } });
    const hasOwnKey = user.plan?.allowUserAiApiKey && user.aiApiKey != null;
    if (!hasOwnKey && user.buildCredits <= 0) {
      return res.status(402).json({     // A4 fix: 402 not 403
        error: 'credits/insufficient',
        remaining: Number(user.buildCredits),
        required: 1,
      });
    }
    next();
  };
  ```

**These middleware are NOT wired to any Sprint 3 routes.** They are created here for Sprint 4 to import.

### VERIFY

```bash
# Files exist at correct paths
ls apps/api/src/middleware/plan.middleware.ts \
   apps/api/src/middleware/credits.middleware.ts
# EXPECTED: both files listed

# Admin bypass is in both files
grep "req.user?.role === 'admin'" \
  apps/api/src/middleware/plan.middleware.ts \
  apps/api/src/middleware/credits.middleware.ts | wc -l
# EXPECTED: 3 (one per exported function — 2 in plan.middleware.ts, 1 in credits.middleware.ts)

# Status code is 402 NOT 403
grep "res.status(403)" \
  apps/api/src/middleware/plan.middleware.ts \
  apps/api/src/middleware/credits.middleware.ts
# EXPECTED: no output (0 matches — 403 must not appear)

grep "res.status(402)" \
  apps/api/src/middleware/plan.middleware.ts \
  apps/api/src/middleware/credits.middleware.ts | wc -l
# EXPECTED: 3 (one per return statement)

# Error codes
grep "project/plan_limit_reached\|plan/feature_not_available\|credits/insufficient" \
  apps/api/src/middleware/plan.middleware.ts \
  apps/api/src/middleware/credits.middleware.ts | wc -l
# EXPECTED: 3 matching lines
```

### DONE WHEN
1. `plan.middleware.ts` and `credits.middleware.ts` exist at correct paths
2. Admin users (`role === 'admin'`) bypass ALL enforcement checks in both files
3. All enforcement responses use HTTP 402 — not 403
4. `enforcePlanLimit` blocks when `user._count.projects >= plan.maxProjects` (non-null)
5. `enforcePlanLimit` allows when `plan.maxProjects` is null (unlimited)
6. `requireBuildCredits` blocks when `buildCredits <= 0` AND no own API key
7. `requireBuildCredits` allows when user has own API key even with 0 credits
8. Error codes: `project/plan_limit_reached`, `plan/feature_not_available`, `credits/insufficient`

---

## T-18 — resetBuildCreditsJob + manageSubscriptionsJob

**Module:** 1.3.6
**Depends on:** T-08
**Ref:** DOC6 §resetBuildCreditsJob, DOC6 §manageSubscriptionsJob, DOC12 §1.3.6, design.md §8

### IMPLEMENT

- Create `apps/api/src/jobs/resetBuildCredits.job.ts`:
  - Cron: `0 0 1 * *` — 1st of month at 00:00 UTC (DOC6 explicit)
  - Finds all users with `Subscription.status = 'active'`
  - For each: sets `user.buildCredits = plan.monthlyBuildCredits`, `user.creditsResetAt = now()`
  - **Does NOT delete `BuildCreditUsage` records** — DOC6 is explicit on this
  - Creates `CronLog` entry on completion: `{ job: 'resetBuildCredits', status: 'success', processedCount }`

- Create `apps/api/src/jobs/manageSubscriptions.job.ts`:
  - Cron: `0 1 * * *` — daily at 01:00 UTC (DOC6 explicit)
  - Finds subscriptions where `endsAt < now()` AND `status = 'active'`
  - Uses Prisma transaction: sets `Subscription.status = 'expired'` + `User.planId = freePlan.id`
  - Creates `CronLog` entry on completion

- Modify `apps/api/src/jobs/scheduler.ts` — register both jobs with correct cron expressions

### VERIFY

```bash
# Files exist
ls apps/api/src/jobs/resetBuildCredits.job.ts \
   apps/api/src/jobs/manageSubscriptions.job.ts
# EXPECTED: both files listed

# Cron expressions are correct
grep "0 0 1 \* \*" apps/api/src/jobs/resetBuildCredits.job.ts
# EXPECTED: 1 matching line

grep "0 1 \* \* \*" apps/api/src/jobs/manageSubscriptions.job.ts
# EXPECTED: 1 matching line

# BuildCreditUsage is NOT deleted in resetBuildCreditsJob
grep "BuildCreditUsage\|buildCreditUsage" apps/api/src/jobs/resetBuildCredits.job.ts | grep "delete"
# EXPECTED: no output (delete must not appear for BuildCreditUsage)

# Both jobs registered in scheduler
grep "resetBuildCredits\|manageSubscriptions" apps/api/src/jobs/scheduler.ts | wc -l
# EXPECTED: 2 matching lines

# Direct invocation test — run jobs manually
# In Node.js REPL or ts-node:
# await resetBuildCreditsJob()
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT job, status, \"processedCount\" FROM cron_logs ORDER BY \"createdAt\" DESC LIMIT 2;"
# EXPECTED: 2 rows — resetBuildCredits + manageSubscriptions with status=success
```

### DONE WHEN
1. `resetBuildCreditsJob` sets `user.buildCredits = plan.monthlyBuildCredits` for all active subscribers
2. `resetBuildCreditsJob` does NOT delete any `BuildCreditUsage` records
3. `manageSubscriptionsJob` sets `subscription.status = 'expired'` for subscriptions past `endsAt`
4. `manageSubscriptionsJob` sets `user.planId` to the free plan ID on expiry
5. Both jobs create `CronLog` entries with `status=success` and `processedCount`
6. Both registered in `scheduler.ts` with correct cron expressions

---

## T-19 — Invoice PDF download

**Module:** 1.3.5
**Depends on:** T-14
**Ref:** requirements.md §8 (FR-1.3.5-05), DOC3 Group 9, design.md §9

### IMPLEMENT

- Create `apps/api/src/services/invoice.service.ts`:
  - `generateInvoicePdf(transactionId, userId): Promise<Buffer>`
  - Uses `pdfkit` (A11 fix — explicit choice: pdfkit ^0.x per generation prompt §Section 10 and tasks.md T-01 install step. Neither pdfkit nor pdf-lib listed in DOC11; pdfkit chosen as it is the primary example throughout the generation prompt.)
  - PDF content: platform name "WebSwiftAI", invoice number (`transactionId`), date, user name/email, plan name, amount, currency, payment method
  - Checks `transaction.userId === userId` — throws 403 if mismatch

- Modify `apps/api/src/controllers/billing.controller.ts` — add `downloadInvoice` handler
- Modify `apps/api/src/routes/billing.routes.ts` — add `GET /invoice/:transactionId`

Response headers:
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="invoice-{transactionId}.pdf"
```

### VERIFY

```bash
USER_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@webswiftai.local","password":"user123!"}' \
  | jq -r '.data.accessToken')

# Get a completed transaction ID
TX_ID=$(psql -h localhost -U webswiftai -d webswiftai_dev -t \
  -c "SELECT id FROM transactions WHERE status='completed' LIMIT 1;" | tr -d ' ')

# Download invoice — check Content-Type
curl -s -o /tmp/invoice_test.pdf -w "%{content_type}" \
  -H "Authorization: Bearer $USER_TOKEN" \
  "http://localhost:4000/api/v1/billing/invoice/$TX_ID"
# EXPECTED: application/pdf

# Verify it's a valid PDF file
file /tmp/invoice_test.pdf
# EXPECTED: PDF document

# Nonexistent transaction returns 404
curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer $USER_TOKEN" \
  "http://localhost:4000/api/v1/billing/invoice/nonexistent-id"
# EXPECTED: 404

# Another user's invoice returns 403
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \
  | jq -r '.data.accessToken')
# (Use a transaction owned by the regular user, attempt download as admin user)
curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:4000/api/v1/billing/invoice/$TX_ID"
# EXPECTED: 403
```

### DONE WHEN
1. `GET /api/v1/billing/invoice/:transactionId` returns `Content-Type: application/pdf`
2. `file` command confirms downloaded file is a valid PDF document
3. PDF contains `transactionId`, amount, date, plan name, and "WebSwiftAI" platform name
4. Nonexistent transaction returns 404
5. Transaction belonging to a different user returns 403
6. `pdfkit` is the PDF library used (not pdf-lib)

---

## T-20 — Sprint 1 & 2 Regression Check

**Module:** All
**Depends on:** T-19
**Ref:** generation prompt §SELF-CHECK F, Sprint 1 baseline, Sprint 2 baseline

### IMPLEMENT

No new code. This task verifies Sprint 3 has not broken Sprint 1 or Sprint 2 functionality.

### VERIFY

```bash
# ── Sprint 1 checks ──────────────────────────────────────────────────

# Health
curl -s http://localhost:4000/health
# EXPECTED: {"db":"ok","redis":"ok"}

# Login
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.accessToken' | head -c 10
# EXPECTED: starts with "eyJ" (valid JWT)

# /me with token
TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' | jq -r '.data.accessToken')
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:4000/api/v1/auth/me | jq '.data.email'
# EXPECTED: "admin@webswiftai.local"

# ── Sprint 2 checks ──────────────────────────────────────────────────

# Admin users list
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/api/v1/admin/users | jq '.total'
# EXPECTED: number >= 1

# System settings
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/api/v1/admin/settings | jq '.data | length'
# EXPECTED: number > 0

# System status (public endpoint — no auth)
curl -s -o /dev/null -w "%{http_code}" http://localhost:4000/api/v1/system/status
# EXPECTED: 200

# ── Build check ──────────────────────────────────────────────────────

pnpm turbo build 2>&1 | tail -3
# EXPECTED: exit code 0, no TypeScript errors

# ── Docker services ──────────────────────────────────────────────────

docker compose ps --format json | jq '[.[] | {name: .Name, state: .State}]'
# EXPECTED: all 5 services with State="running"
```

### DONE WHEN
1. `GET /health` returns `{"db":"ok","redis":"ok"}`
2. Login returns valid JWT token starting with `eyJ`
3. `GET /auth/me` with token returns correct user email
4. `GET /admin/users` returns paginated list with at least 1 user
5. `GET /system/status` returns 200 without authentication
6. `pnpm turbo build` exits with code 0 — zero TypeScript errors
7. All 5 Docker services are in running state