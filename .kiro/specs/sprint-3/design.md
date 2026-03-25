# Sprint 3 — Plans, Billing & Subscriptions
## Design

**Source of truth:** DOC1 (architecture), DOC2 (schema), DOC3 (API), DOC7 (plugin system), DOC11 (file structure), DOC13 (frontend design)

---

## 1. Architecture Overview

Sprint 3 adds a monetisation layer on top of the existing Express API and Next.js frontend. The key architectural components are:

```
apps/api/src/
  plugins/                        ← DOC11 §plugins; PluginManager.ts lives here (DOC7 §7.3, DOC12 §1.3.2)
    PluginManager.ts              ← DOC7 §7.3 + DOC12 §1.3.2 FILES [Fix Extra-2: NOT lib/pluginManager.ts]
    contracts/
      Plugin.interface.ts
      PaymentGateway.interface.ts
    gateways/
      stripe/stripe.plugin.ts
      paypal/paypal.plugin.ts
      bank-transfer/bankTransfer.plugin.ts
  routes/
    billing.routes.ts
    admin.routes.ts               ← extended with plan/plugin/subscription/transaction endpoints
    webhooks.routes.ts
  controllers/
    billing.controller.ts
    webhooks.controller.ts
    admin/
      plans.controller.ts
      plugins.controller.ts
      subscriptions.controller.ts
      transactions.controller.ts
  services/
    billing.service.ts
    subscription.service.ts
    invoice.service.ts
  middleware/
    plan.middleware.ts
    credits.middleware.ts
  jobs/
    resetBuildCredits.job.ts
    manageSubscriptions.job.ts

apps/web/app/
  dashboard/
    billing/page.tsx
    plans/page.tsx
  admin/
    plans/page.tsx
    plugins/page.tsx
    subscriptions/page.tsx
    transactions/page.tsx

apps/web/components/
  billing/
    PlanCard.tsx
    BillingDashboard.tsx
    TransactionTable.tsx
    PaymentModal.tsx
    PaymentMethodSelector.tsx     ← DOC11 §D.13 name [Fix A9: NOT GatewaySelector.tsx]
    BankTransferInstructions.tsx
    InvoiceDownload.tsx
  admin/billing/
    AdminPlanCard.tsx
    PlanFormModal.tsx
    PluginCard.tsx
    PluginConfigModal.tsx
    SubscriptionTable.tsx
    TransactionAdminTable.tsx
```

> **A9 note:** The generation prompt §9.2 calls this component `GatewaySelector.tsx`. DOC11 §D.13 names it `PaymentMethodSelector.tsx` (Sprint 3). DOC11 is the file structure authority — `PaymentMethodSelector.tsx` is the correct name.
> The generation prompt §9.3 references `CreditDisplay.tsx` for the billing page credit bar. DOC11 §D.11 places `CreditDisplay.tsx` in Sprint 4 builder components. For Sprint 3, the credit usage bar is rendered inline within `BillingDashboard.tsx` — no separate component.

---

## 2. Plugin System Design

### 2.1 PaymentGatewayPlugin Interface (DOC7 §7.2)

> **Extra-3 conflict note:** DOC7 §7.2 defines the primary payment method as `initPayment()`. The generation prompt §4, §5, §6 consistently uses `createCheckoutSession()`. Per user instruction, the generation prompt takes precedence for spec content. Method name in this spec is `createCheckoutSession()`. Developers must be aware that DOC7 §7.2 uses `initPayment()` — this discrepancy must be resolved at implementation time.

```typescript
// apps/api/src/plugins/contracts/PaymentGateway.interface.ts
// [Ref: DOC7 §7.2 — 8 methods; method name aligned to generation prompt §4–6]

export interface CheckoutParams {
  userId: number;
  planId: number;
  price: number;          // from Plan.price (Decimal)
  billingPeriod: string;  // from Plan.billingPeriod enum
  successUrl: string;     // constructed from APP_URL
  cancelUrl: string;      // constructed from APP_URL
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
  // Primary payment initiation [prompt §4–6 name; DOC7 §7.2 calls this initPayment]
  createCheckoutSession(params: CheckoutParams): Promise<CheckoutResult>;
  handleWebhook(rawBody: Buffer, signature: string): Promise<WebhookEvent>;
  // Handle callback after user completes payment [DOC7 §7.2]
  callback(query: Record<string, string>): Promise<{ redirectUrl: string }>;
  cancelSubscription(externalSubscriptionId: string): Promise<void>;
  getSubscriptionStatus(subscriptionId: string): Promise<{ status: string; endsAt?: Date }>;
  getSupportedCurrencies(): string[];
  supportsAutoRenewal(): boolean;
  requiresManualApproval(): boolean;
}
```

### 2.2 PluginManager (DOC7 §7.3)

```typescript
// apps/api/src/plugins/PluginManager.ts
// [Fix Extra-2: path is apps/api/src/plugins/PluginManager.ts per DOC7 §7.3 + DOC12 §1.3.2 FILES]
// NOT apps/api/src/lib/pluginManager.ts

class PluginManager {
  private cache = new Map<string, PaymentGatewayPlugin>();

  async getPaymentGateway(slug: string): Promise<PaymentGatewayPlugin | null>
  // Queries Plugin table for status='active' AND type='payment_gateway' AND slug=slug
  // Decrypts Plugin.config, instantiates plugin class, caches in map

  async getActivePaymentGateways(): Promise<PaymentGatewayPlugin[]>
  // Returns all active payment gateway plugins

  invalidate(slug: string): void
  // Clears cached plugin instance — called after config/toggle change
}

export const pluginManager = new PluginManager();
```

`pluginManager.getPaymentGateway()` is called lazily on first use. `invalidate()` is called in `plugins.controller.ts` after any config or toggle change.

### 2.3 Plugin Config Encryption

Plugin config is stored as an encrypted JSON string in `Plugin.config String? @db.Text`.

```typescript
// Saving config
const plainConfig = { secret_key: 'sk_live_...', webhook_secret: 'whsec_...' };
const encrypted = encrypt(JSON.stringify(plainConfig)); // uses existing encryption.ts
await prisma.plugin.update({ where: { id }, data: { config: encrypted } });

// Loading config
const decrypted = JSON.parse(decrypt(plugin.config));
```

Sensitive fields (marked `sensitive: true` in `metadata.configSchema`) are masked as `'****'` in API responses.

---

## 3. API Design

### 3.1 Route Registration

```typescript
// apps/api/src/index.ts additions
import billingRouter from './routes/billing.routes';
app.use('/api/v1/billing', authMiddleware, billingRouter);

// Webhook routes (no auth — signature verification instead)
app.post('/api/v1/webhooks/stripe', express.raw({ type: 'application/json' }), stripeWebhookHandler);
app.post('/api/v1/webhooks/paypal', express.json(), paypalWebhookHandler);

// Admin routes extended (existing admin.routes.ts)
// Adds: /api/v1/admin/plans, /api/v1/admin/plugins, /api/v1/admin/subscriptions, /api/v1/admin/transactions
```

### 3.2 Billing Routes (`billing.routes.ts`)

| Method | Path | Handler | Auth |
|--------|------|---------|------|
| GET | `/plans` | `getPublicPlans` | None |
| GET | `/subscription` | `getMySubscription` | User |
| POST | `/subscribe` | `createCheckout` | User |
| POST | `/cancel` | `cancelSubscription` | User |
| POST | `/portal` | `createPortalSession` | User (Stripe only) |
| GET | `/invoice/:transactionId` | `downloadInvoice` | User (own only) |
| GET | `/projects/:id/build-credits` | `getBuildCredits` | User |

[Fix A7: POST /billing/portal added per generation prompt Criterion 4.4 + DOC3 Group 9]
[Fix A8: GET /projects/:id/build-credits added per generation prompt Criterion 7.3]

### 3.3 Admin Routes (additions to `admin.routes.ts`)

**Plans:**
| Method | Path | Handler |
|--------|------|---------|
| GET | `/admin/plans` | `getPlans` |
| POST | `/admin/plans` | `createPlan` |
| PUT | `/admin/plans/reorder` | `reorderPlans` |
| PUT | `/admin/plans/:id` | `updatePlan` |
| DELETE | `/admin/plans/:id` | `deletePlan` |
| POST | `/admin/plans/:id/templates` | `assignTemplate` |
| DELETE | `/admin/plans/:id/templates/:templateId` | `removeTemplate` |

**Plugins:**
[Fix Extra-1: paths use `:slug` per DOC3 Group 17 and DOC12 §1.3.2 DONE CRITERIA]

| Method | Path | Handler |
|--------|------|---------|
| GET | `/admin/plugins` | `getPlugins` |
| PUT | `/admin/plugins/:slug/config` | `savePluginConfig` |
| POST | `/admin/plugins/:slug/activate` | `activatePlugin` |
| POST | `/admin/plugins/:slug/deactivate` | `deactivatePlugin` |

**Subscriptions:**
| Method | Path | Handler |
|--------|------|---------|
| GET | `/admin/subscriptions` | `getSubscriptions` |
| GET | `/admin/subscriptions/:id` | `getSubscription` |
| PUT | `/admin/subscriptions/:id` | `updateSubscription` |
| DELETE | `/admin/subscriptions/:id` | `cancelSubscription` |

**Transactions:**
| Method | Path | Handler |
|--------|------|---------|
| GET | `/admin/transactions` | `getTransactions` |
| GET | `/admin/transactions/:id` | `getTransaction` |
| POST | `/admin/transactions/:id/approve` | `approveTransaction` |
| POST | `/admin/transactions/:id/reject` | `rejectTransaction` |

### 3.4 Webhook Routes

```typescript
// Stripe webhook — raw body required for signature verification
POST /api/v1/webhooks/stripe
// express.raw({ type: 'application/json' }) middleware applied before this route
// stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], webhookSecret)

// PayPal webhook
POST /api/v1/webhooks/paypal
// PayPal SDK webhook verification
```

---

## 4. Data Flow

### 4.1 Subscription Checkout Flow

```
User clicks "Upgrade" → POST /api/v1/billing/subscribe
  → billing.service.ts: validatePlan, loadPlugin, createCheckoutSession
  → Plugin: creates gateway session
  → DB: Subscription { status: 'pending', externalSubscriptionId }
  → Response: { checkoutUrl }
  → User redirected to gateway checkout
  → Gateway calls webhook
  → POST /api/v1/webhooks/stripe (or /paypal)
  → webhookHandler: verifySignature, parseEvent
  → subscription.service.ts: activateSubscription(externalSubscriptionId)
    → Subscription.status = 'active'
    → User.planId = plan.id
    → User.buildCredits = plan.monthlyBuildCredits
    → Transaction { status: 'completed', type: 'subscription' }
  → Response: 200
```

### 4.2 Bank Transfer Flow

```
User selects Bank Transfer → POST /api/v1/billing/subscribe { gateway: 'bank_transfer' }
  → bankTransfer.plugin.createCheckoutSession
    → Generates reference: WSA-{YYYYMMDD}-{6charHex} [generation prompt §Section 7]
    → Returns bank details + reference
  → DB: Subscription { status: 'pending' }
  → DB: Transaction { status: 'pending', metadata: { reference } }
  → Response: { checkoutUrl: '/dashboard/billing/bank-transfer-instructions', sessionId }
  → Admin sees pending transaction in admin_transactions
  → Admin clicks Approve → POST /api/v1/admin/transactions/:id/approve
  → subscription.service.ts: activateSubscription(subscriptionId)
```

### 4.3 Credit Reset Job Flow (DOC6)

```
Cron: 0 0 1 * * (1st of month, 00:00 UTC)
  → resetBuildCreditsJob runs
  → Query: users with active subscription
  → For each user:
      user.buildCredits = user.plan.monthlyBuildCredits
      user.creditsResetAt = now()
      // NOTE: BuildCreditUsage records are NOT deleted (DOC6 explicit)
  → CronLog entry created
```

---

## 5. Database Interactions

### 5.1 Key Model Field Names (DOC2 — source of truth)

**Plan model** (critical — use these exact field names):
```prisma
model Plan {
  price            Decimal
  billingPeriod    BillingPeriod    // enum: monthly | yearly | lifetime
  monthlyBuildCredits BigInt        // NOT maxBuildsPerMonth
  sortOrder        Int              // NOT order
  features         Json?            // string[] — marketing bullets
  maxStorageMb     BigInt?
  // ... other fields
}
```

**Subscription model** (critical):
```prisma
model Subscription {
  externalSubscriptionId  String?          // NOT stripeSubscriptionId
  paymentMethod           PaymentMethod    // enum, NOT gateway string
  status                  SubscriptionStatus
  cancelAtPeriodEnd       Boolean
  startsAt                DateTime?
  endsAt                  DateTime?
}
```

**Transaction model** (critical):
```prisma
model Transaction {
  transactionId         String @unique    // internal ID
  externalTransactionId String?           // gateway's ID
  paymentMethod         PaymentMethod     // enum
  type                  TransactionType   // enum: subscription | addon | refund | manual
  status                TransactionStatus // enum: pending | completed | failed | refunded
  metadata              Json?             // bank transfer reference, gateway response
}
```

**User model** (relevant fields):
```prisma
model User {
  stripeCustomerId  String?   // stored on User, NOT on Subscription
  buildCredits      BigInt
  creditsResetAt    DateTime?
  planId            Int?
}
```

### 5.2 Prisma Query Patterns

```typescript
// Activate subscription after payment (atomic transaction)
await prisma.$transaction([
  prisma.subscription.update({
    where: { id: subscriptionId },
    data: { status: 'active', startsAt: new Date(), endsAt: calculateEndsAt(plan.billingPeriod) },
  }),
  prisma.user.update({
    where: { id: userId },
    data: { planId: plan.id, buildCredits: plan.monthlyBuildCredits },
  }),
  prisma.transaction.create({
    data: {
      userId, planId: plan.id, subscriptionId,
      type: 'subscription', status: 'completed',
      paymentMethod: mapGatewayToPaymentMethod(gateway),
      amount: plan.price, currency: 'USD',
      externalTransactionId,
    },
  }),
]);
```

---

## 6. Frontend Design

### 6.1 Design System Tokens (DOC13)

All components use CSS custom properties — no hardcoded hex values:
- `var(--bg-surface)` — card backgrounds
- `var(--bg-surface-raised)` — elevated surfaces
- `var(--brand-primary)` — violet-600 / violet-400 dark
- `var(--text-primary)`, `var(--text-secondary)`, `var(--text-tertiary)`
- `var(--border-default)` — card borders
- `var(--bg-success)`, `var(--bg-error)`, `var(--bg-warning)` — status backgrounds

### 6.2 Plans Page (`/dashboard/plans`)

Based on Stitch `plans/code.html`:
- Full-page layout within dashboard shell
- Centered header: "Choose a plan" h1, subtitle, Monthly/Yearly toggle
- 3-column plan grid (1 col mobile, 3 col desktop)
- Free plan: `bg-surface-container-low`, "Current Plan" button (outlined)
- Pro plan: `bg-white border-2 border-primary shadow-2xl`, "Most Popular" badge (absolute, top center), "Get Pro" button (filled primary)
- Business plan: same as Free styling
- Payment modal overlay: cardholder name, card number, expiry/CVC, plan summary card, "Confirm Upgrade" button

### 6.3 Billing Dashboard (`/dashboard/settings/billing`)

Based on Stitch `billing/code.html`:
- Asymmetric grid: 8/12 cols for current plan card, 4/12 for payment method + promo
- Current plan card: plan name, billing period, renewal date, price, credits usage bar (gradient, rendered inline — not a separate component), "Change Plan" + "Buy Add-ons" buttons
- Transaction history table: Date, Description (plan name + invoice number), Amount, Status (Paid badge), Download invoice (hover reveal)
- "Load More" button at table bottom

### 6.4 PaymentMethodSelector.tsx (DOC11 §D.13)

[Fix A9: DOC11 §D.13 names this component `PaymentMethodSelector.tsx`, not `GatewaySelector.tsx`]
[Ref: DOC14 Page 13 — gateway selection section, generation prompt §9.2]

Props: `selected: string, onChange: (gateway: string) => void, availableGateways: { slug: string, name: string, logo: string }[]`

Structure:
- Only renders if `availableGateways.length > 1`
- If only one gateway active: skip this component, use that gateway automatically
- Shows radio-button style cards for each active gateway
- Stripe card shows Stripe logo; PayPal card shows PayPal logo; Bank Transfer shows bank icon

### 6.5 Admin Plans Page (`/admin/plans`)

Based on Stitch `admin_plans/code.html`:
- 3-column card grid with drag-to-reorder
- Each card: icon, name, price + `/mo`, credits/projects/subdomains stats, features list, Active/Public/Internal badge, edit/delete buttons
- "Most Popular" card: `bg-primary` border wrapper, `scale-105` transform
- Bottom stats: Plan Adoption %, Avg Revenue/User, Active Subscriptions
- "Save Order" button in centered pill at bottom

### 6.6 Admin Plugins Page (`/admin/plugins`)

Based on Stitch `admin_plugins/code.html`:
- 3-column card grid: Stripe, PayPal, Bank Transfer
- Each card: icon, name, description, active/inactive toggle switch, configured/not-configured status dot
- "Configure" / "Configure Now" / "Edit Details" button per card
- Configuration modal: fields from `metadata.configSchema`, webhook URL hint
- Footer stats: Total Plugins, Active Now, Monthly Volume, Success Rate

### 6.7 Admin Subscriptions Page (`/admin/subscriptions`)

Based on Stitch `admin_subscriptions/code.html`:
- Stats bento grid: MRR (3 cols), Active Subscribers (3 cols), Churn Rate (6 cols, primary-container bg)
- Filter bar: search input, status select, gateway select, Apply button
- Data table: User, Plan, Status, Gateway, Amount, Dates, Actions
- Row actions (hover reveal): Extend, Cancel, Add Note icons

### 6.8 Admin Transactions Page (`/admin/transactions`)

Based on Stitch `admin_transactions/code.html`:
- Stats row: Monthly Revenue, Total Volume, Success Rate, Failed Charges
- Pending bank transfers banner (amber, left-border) — conditional render
- Data table: User, Reference, Description, Gateway, Amount, Status, Date, Actions
- Pending rows: Approve (emerald) + Reject (rose) action buttons
- Export CSV button in page header

---

## 7. Middleware Design

### 7.1 plan.middleware.ts

```typescript
// apps/api/src/middleware/plan.middleware.ts
export const enforcePlanLimit = (resource: 'projects') => async (req, res, next) => {
  // [Fix A3] Admin bypass — per generation prompt §Section 12 Code Integrity Rules
  if (req.user.role === 'admin') return next();

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { plan: true, _count: { select: { projects: { where: { deletedAt: null } } } } },
  });
  if (user.plan?.maxProjects !== null && user._count.projects >= (user.plan?.maxProjects ?? 0)) {
    // [Fix A4] 402 per generation prompt §Section 8 — NOT 403
    return res.status(402).json({ error: { code: 'project/plan_limit_reached', upgradeUrl: '/dashboard/plans' } });
  }
  next();
};

export const requirePlanFeature = (feature: keyof Plan) => async (req, res, next) => {
  // [Fix A3] Admin bypass
  if (req.user.role === 'admin') return next();

  const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { plan: true } });
  if (!user.plan?.[feature]) {
    return res.status(402).json({ error: { code: 'plan/feature_not_available' } });
  }
  next();
};
```

### 7.2 credits.middleware.ts

```typescript
// apps/api/src/middleware/credits.middleware.ts
export const requireBuildCredits = async (req, res, next) => {
  // [Fix A3] Admin bypass — per generation prompt §Section 12 Code Integrity Rules
  if (req.user.role === 'admin') return next();

  const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { plan: true } });
  const hasOwnKey = user.plan?.allowUserAiApiKey && user.aiApiKey != null;
  if (!hasOwnKey && user.buildCredits <= 0) {
    // [Fix A4] 402 per generation prompt §Section 8 — NOT 403
    return res.status(402).json({
      error: { code: 'credits/insufficient' },
      remaining: Number(user.buildCredits),
      required: 1,
    });
  }
  next();
};
```

---

## 8. Background Jobs Design

### 8.1 resetBuildCreditsJob (DOC6)

```typescript
// apps/api/src/jobs/resetBuildCredits.job.ts
// Cron: '0 0 1 * *' — 1st of month, midnight UTC
export async function resetBuildCreditsJob(): Promise<void> {
  const activeSubscriptions = await prisma.subscription.findMany({
    where: { status: 'active' },
    include: { user: true, plan: true },
  });

  for (const sub of activeSubscriptions) {
    await prisma.user.update({
      where: { id: sub.userId },
      data: {
        buildCredits: sub.plan.monthlyBuildCredits,
        creditsResetAt: new Date(),
        // BuildCreditUsage records are NOT deleted — DOC6 explicit
      },
    });
  }

  await prisma.cronLog.create({
    data: { job: 'resetBuildCredits', status: 'success', processedCount: activeSubscriptions.length },
  });
}
```

### 8.2 manageSubscriptionsJob

```typescript
// apps/api/src/jobs/manageSubscriptions.job.ts
// Cron: '0 1 * * *' — daily at 01:00 UTC
export async function manageSubscriptionsJob(): Promise<void> {
  const freePlan = await prisma.plan.findFirst({ where: { slug: 'free' } });

  const expired = await prisma.subscription.findMany({
    where: { status: 'active', endsAt: { lt: new Date() } },
  });

  for (const sub of expired) {
    await prisma.$transaction([
      prisma.subscription.update({ where: { id: sub.id }, data: { status: 'expired' } }),
      prisma.user.update({ where: { id: sub.userId }, data: { planId: freePlan?.id ?? null } }),
    ]);
  }

  await prisma.cronLog.create({
    data: { job: 'manageSubscriptions', status: 'success', processedCount: expired.length },
  });
}
```

---

## 9. New Dependencies

The following packages must be added to `apps/api/package.json`:

| Package | Version | Purpose |
|---------|---------|---------|
| `stripe` | `^17.x` | Stripe payment gateway plugin |
| `@paypal/checkout-server-sdk` | `^1.x` | PayPal payment gateway plugin (DOC7 §7.4) |
| `pdfkit` | latest | Invoice PDF generation [Fix A11: explicit choice — see NFR-04] |
| `@types/pdfkit` | latest | TypeScript types for pdfkit (dev dependency) |

The following package must be added to `apps/web/package.json`:

| Package | Version | Purpose |
|---------|---------|---------|
| `@stripe/stripe-js` | `^4.x` | Stripe.js for frontend card handling |

`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is already in `.env.example`.

### PayPal Sandbox/Live URL Switching

[Fix A10: per generation prompt §Section 6 and Self-Check H]

The PayPal plugin reads `PAYPAL_MODE` env var to switch between sandbox and live API base URLs:

```typescript
// apps/api/src/plugins/gateways/paypal/paypal.plugin.ts
const PAYPAL_BASE_URL =
  process.env.PAYPAL_MODE === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';
```

- `PAYPAL_MODE=sandbox` → uses `https://api-m.sandbox.paypal.com` (test environment)
- `PAYPAL_MODE=live` → uses `https://api-m.paypal.com` (production)

Default in `.env.example` is `PAYPAL_MODE=sandbox`. The `@paypal/checkout-server-sdk` environment is set accordingly:

```typescript
const environment =
  process.env.PAYPAL_MODE === 'sandbox'
    ? new paypal.core.SandboxEnvironment(clientId, clientSecret)
    : new paypal.core.LiveEnvironment(clientId, clientSecret);
```

---

## 10. File Structure (DOC11 authoritative paths)

```
apps/api/src/
  plugins/                                    ← DOC11 §plugins
    PluginManager.ts                          ← [Fix Extra-2: DOC7 §7.3 + DOC12 §1.3.2]
    contracts/
      Plugin.interface.ts
      PaymentGateway.interface.ts
    gateways/
      stripe/
        stripe.plugin.ts
      paypal/
        paypal.plugin.ts
      bank-transfer/
        bankTransfer.plugin.ts
  routes/
    billing.routes.ts
    webhooks.routes.ts
  controllers/
    billing.controller.ts
    webhooks.controller.ts
    admin/
      plans.controller.ts
      plugins.controller.ts
      subscriptions.controller.ts
      transactions.controller.ts
  services/
    billing.service.ts
    subscription.service.ts
    invoice.service.ts
  middleware/
    plan.middleware.ts
    credits.middleware.ts
  jobs/
    resetBuildCredits.job.ts
    manageSubscriptions.job.ts

apps/web/app/
  dashboard/
    plans/
      page.tsx
    settings/
      billing/
        page.tsx
  admin/
    plans/
      page.tsx
    plugins/
      page.tsx
    subscriptions/
      page.tsx
    transactions/
      page.tsx

apps/web/components/
  billing/
    PlanCard.tsx
    BillingDashboard.tsx
    TransactionTable.tsx
    PaymentModal.tsx
    PaymentMethodSelector.tsx               ← DOC11 §D.13 [Fix A9: NOT GatewaySelector.tsx]
    BankTransferInstructions.tsx
    InvoiceDownload.tsx
  admin/billing/
    AdminPlanCard.tsx
    PlanFormModal.tsx
    PluginCard.tsx
    PluginConfigModal.tsx
    SubscriptionTable.tsx
    TransactionAdminTable.tsx
```
