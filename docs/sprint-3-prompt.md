KIRO — SPRINT 3 SPEC GENERATION PROMPT

WebSwiftAI — Plans, Billing & Subscriptions

Weeks 5–6 | Modules 1.3.1 through 1.3.6

BEFORE YOU WRITE A SINGLE LINE

This prompt generates THREE files:

specs/sprint-3/requirements.md

specs/sprint-3/design.md

specs/sprint-3/tasks.md

Do NOT execute anything. Do NOT write any application code. Do NOT assume anything. Every decision must trace back to a source document.

STEP 0 — READ ALL REFERENCE DOCUMENTS FIRST

Open and fully read every document listed below before writing any spec. Do not write from memory. If you cannot find a fact in these documents, mark it explicitly as UNVERIFIED — do not invent it.

docs/01_architecture.md          ← env vars, package structure, port assignments docs/02_database.md              ← Plan, Subscription, Transaction, Plugin, PlanTemplate,                                     BuildCreditUsage models — read every field carefully docs/03_api.md                   ← Group 9 (Billing), Group 12 (Webhooks),                                     Group 14 (Admin Plans), Group 16 (Admin Subscriptions),                                     Group 17 (Admin Plugins) — these are the ONLY endpoints                                     Sprint 3 implements docs/07_plugins.md               ← PluginManifest interface, PaymentGatewayPlugin interface,                                     PluginManager class, Stripe/PayPal/BankTransfer configs docs/08_frontend.md              ← component patterns, api-client.ts, billing hooks docs/09_phase1_plan.md           ← Sprint 3 task list and acceptance criteria docs/11_file_structure.md        ← exact file paths for every file to create in Sprint 3 docs/12_module_tracker.md        ← modules 1.3.1–1.3.6 (Sprint 3 scope ONLY) — done criteria docs/13_design_guide.md          ← CSS tokens, component patterns, data table pattern docs/14_page_content.md          ← Pages 12, 13, 21, 24, 25, 26 (billing, plans, admin pages) docs/15_stitch_design_index.md   ← Stitch folder mapping for Sprint 3 modules 

Stitch design files to open for Sprint 3 (open screen.png AND code.html for each):

stich_designs/.../admin_plans/ stich_designs/.../admin_plugins/ stich_designs/.../billing/ stich_designs/.../plans/ stich_designs/.../admin_subscriptions/ stich_designs/.../admin_transactions/ 

SPRINT 3 BOUNDARY — STRICT

Sprint 3 contains exactly these 6 modules:

1.3.1 — AdminPlans 1.3.2 — PluginSystem 1.3.3 — StripePayments 1.3.4 — PayPalPayments 1.3.5 — BankTransferPayments 1.3.6 — PlanEnforcement 

Already complete in Sprints 1 & 2 — do NOT re-implement or modify:

All auth endpoints and pages

All 29 Prisma models (schema is locked — no new migrations unless Sprint 3 explicitly needs them)

Admin user management, impersonation, system settings

Email/password auth, Google OAuth, email verification

Dashboard shell layout (sidebar, topbar)

OUT OF SCOPE for Sprint 3 — do not include:

Projects, builder UI, AI orchestration → Sprint 4

Site preview, publishing, custom domains → Sprint 5

Referral system, notifications, GDPR, landing page → Sprint 6

Supabase integration → Phase 2

Socket.io Redis adapter → Phase 2

Team management, white-label mode → Phase 2

STEP 1 — WRITE specs/sprint-3/requirements.md

This file defines what must be true when Sprint 3 is done. Every criterion must be verifiable via curl, psql, or browser. No vague language. No "should work" or "mostly complete."

Structure of requirements.md

# Sprint 3 Requirements — Plans, Billing & Subscriptions  ## Overview Sprint 3 implements the complete billing system: plan management, plugin-based payment gateways, and subscription lifecycle management. When Sprint 3 is done, a user can subscribe to a paid plan using Stripe, PayPal, or bank transfer, and the platform enforces their limits on subsequent API calls.  ---  ## Requirement 1 — Environment Variables All Sprint 3 env vars must be present in .env.example with placeholder values.  Criterion 1.1: The following Stripe env vars exist in .env.example:   - STRIPE_PUBLISHABLE_KEY=   - STRIPE_SECRET_KEY=   - STRIPE_WEBHOOK_SECRET=   - STRIPE_SUCCESS_URL=http://localhost:3000/dashboard/billing?success=true   - STRIPE_CANCEL_URL=http://localhost:3000/dashboard/billing?cancelled=true  Criterion 1.2: The following PayPal env vars exist in .env.example:   - PAYPAL_CLIENT_ID=   - PAYPAL_CLIENT_SECRET=   - PAYPAL_MODE=sandbox  Criterion 1.3: No new env vars are added beyond the above unless explicitly justified with a reference to DOC1 or DOC3.  ---  ## Requirement 2 — Admin Plans Management (Module 1.3.1)  Criterion 2.1: GET /api/v1/admin/plans returns all plans ordered by   their `order` field ascending. Response shape:   { data: Plan[], total: number }  Criterion 2.2: POST /api/v1/admin/plans creates a new plan in DB.   Required fields: name, slug, monthlyPrice, yearlyPrice, maxProjects,   maxBuildsPerMonth, maxStorageMb, features (JSON).   Returns 201 with the created plan.   Returns 400 with error code plan/slug-taken if slug already exists.  Criterion 2.3: PUT /api/v1/admin/plans/:id updates an existing plan.   Returns 200 with updated plan.   Returns 404 with error code plan/not-found if id does not exist.  Criterion 2.4: DELETE /api/v1/admin/plans/:id deletes a plan.   Returns 400 with error code plan/has-subscribers if any active   Subscription references this plan. A plan with active subscribers   cannot be deleted.   Returns 204 on success.  Criterion 2.5: PUT /api/v1/admin/plans/reorder accepts { ids: string[] }   and updates the `order` field of each plan to match the array index.   Returns 200 { success: true }.  Criterion 2.6: The /admin/plans page matches admin_plans/screen.png.   Must include: DataTable with all plans, create/edit/delete actions,   drag-to-reorder, feature badge list per plan.  ---  ## Requirement 3 — Plugin System (Module 1.3.2)  Criterion 3.1: GET /api/v1/admin/plugins returns all 3 seeded plugins   (stripe, paypal, bank_transfer) with their current status and   config (sensitive fields masked with "•••••").  Criterion 3.2: POST /api/v1/admin/plugins/:slug/activate enables the plugin.   Sets status=active in DB. Returns 200.   Returns 404 if slug not found.   Returns 400 with error code plugin/config-incomplete if required   config fields are empty.  Criterion 3.3: POST /api/v1/admin/plugins/:slug/deactivate disables the plugin.   Sets status=inactive in DB. Returns 200.  Criterion 3.4: PUT /api/v1/admin/plugins/:slug/config updates plugin   configuration in DB. Sensitive fields (secret keys, API keys) are   stored encrypted using the same AES-256-GCM encryption from Sprint 2.   Returns 200 { success: true }.  Criterion 3.5: The /admin/plugins page matches admin_plugins/screen.png.   Shows plugin card for each gateway with: logo, name, status badge,   configure button, activate/deactivate toggle.  Criterion 3.6: PluginManager class resolves the correct plugin instance   based on slug. getActivePaymentGateways() returns only plugins with   status=active.  ---  ## Requirement 4 — Stripe Payments (Module 1.3.3)  Criterion 4.1: POST /api/v1/billing/subscribe/:planId with gateway=stripe   creates a Stripe Checkout Session and returns { checkoutUrl: string }.   The user is redirected to this URL.   Returns 400 if Stripe plugin is not active.   Returns 400 with billing/already-subscribed if user has an active subscription.  Criterion 4.2: Stripe webhook endpoint POST /api/v1/webhooks/stripe   validates the Stripe-Signature header using STRIPE_WEBHOOK_SECRET.   Returns 400 if signature is invalid.   Returns 200 for all other webhook events (even unhandled ones).  Criterion 4.3: Stripe webhook handles these events:   - checkout.session.completed → creates Subscription + Transaction records   - invoice.paid → extends subscription period, marks Transaction as completed   - invoice.payment_failed → sets subscription status=past_due   - customer.subscription.deleted → sets subscription status=cancelled  Criterion 4.4: POST /api/v1/billing/portal creates a Stripe Customer Portal   session and returns { portalUrl: string }.   Returns 400 if user has no stripeCustomerId.   Returns 400 if Stripe plugin is not active.  Criterion 4.5: GET /api/v1/billing/subscription returns the user's current   subscription with plan details and remaining credits.   Returns { subscription: null, plan: freePlan } if no active subscription.  Criterion 4.6: The /dashboard/billing page matches billing/screen.png.   Shows: current plan, next billing date, credits remaining, upgrade button,   transaction history table.  Criterion 4.7: The /dashboard/billing/plans page matches plans/screen.png.   Shows all active plans in card layout with monthly/yearly toggle.   Subscribe button disabled if already on that plan.   Calls correct gateway based on user's selected/active gateway.  ---  ## Requirement 5 — PayPal Payments (Module 1.3.4)  Criterion 5.1: POST /api/v1/billing/paypal/create-order creates a PayPal   order for the given planId and returns { orderId: string, approveUrl: string }.   Returns 400 if PayPal plugin is not active.  Criterion 5.2: POST /api/v1/billing/paypal/capture-order captures an   approved PayPal order using { orderId: string }.   On success: creates Subscription + Transaction records in DB.   Returns 200 { success: true, subscriptionId: string }.  Criterion 5.3: PayPal webhook endpoint POST /api/v1/webhooks/paypal   verifies the webhook payload using PayPal's verify-webhook-signature API.   Handles: PAYMENT.CAPTURE.COMPLETED → marks transaction completed,   BILLING.SUBSCRIPTION.CANCELLED → sets subscription status=cancelled.   Returns 200 for all events.  Criterion 5.4: PayPal sandbox credentials in .env allow a complete   test subscription flow in sandbox mode without real money.  ---  ## Requirement 6 — Bank Transfer Payments (Module 1.3.5)  Criterion 6.1: POST /api/v1/billing/bank-transfer/initiate creates a   Transaction record with status=pending and returns:   { transactionId, bankName, accountNumber, reference, instructions }.   The reference code is unique per transaction (format: WSA-{YYYYMMDD}-{6charHex}).   Returns 400 if bank_transfer plugin is not active.  Criterion 6.2: GET /api/v1/admin/transactions returns all transactions   with pagination: { data: Transaction[], total, page, perPage }.   Supports query params: ?status=pending&gateway=bank_transfer&page=1&perPage=20.  Criterion 6.3: POST /api/v1/admin/transactions/:id/approve sets   transaction status=completed, creates or activates Subscription for the user,   and sends a subscription confirmation email via the email service.   Returns 200 { success: true }.   Returns 404 if transaction not found.   Returns 400 with billing/already-processed if transaction is not pending.  Criterion 6.4: POST /api/v1/admin/transactions/:id/reject sets   transaction status=failed and sends a rejection email to the user.   Returns 200 { success: true }.  Criterion 6.5: GET /api/v1/admin/subscriptions returns all subscriptions   with user and plan details. Supports ?status=active&page=1&perPage=20.  Criterion 6.6: PUT /api/v1/admin/subscriptions/:id accepts   { action: "extend" | "cancel" | "activate", expiresAt?: string }.   extend: updates endsAt to the given date.   cancel: sets status=cancelled.   activate: sets status=active.   Returns 200 { success: true }.  Criterion 6.7: /admin/subscriptions page matches admin_subscriptions/screen.png. Criterion 6.8: /admin/transactions page matches admin_transactions/screen.png.  ---  ## Requirement 7 — Plan Enforcement Middleware (Module 1.3.6)  Criterion 7.1: planEnforcement middleware in   apps/api/src/middleware/planEnforcement.ts exports these guards:   - requireActiveSubscription: returns 402 if user has no active subscription   - checkProjectLimit: returns 402 with billing/project-limit-reached if     user's project count >= plan.maxProjects (and maxProjects != -1)   - checkBuildCredits(creditsRequired: number): returns 402 with     billing/insufficient-credits if user's remaining credits < creditsRequired  Criterion 7.2: GET /api/v1/billing/plans returns all plans where   isActive=true, ordered by `order` ascending.   This is a PUBLIC endpoint (no auth required).  Criterion 7.3: GET /api/v1/projects/:id/build-credits returns:   { remaining: number, total: number, usingOwnKey: boolean,     selectedModelCost: number }.   (This endpoint is referenced in DOC3 but the credit display is first    tested here as a billing sprint prerequisite for Sprint 4.)  Criterion 7.4: BullMQ cron job resetBuildCreditsJob runs on   schedule "0 0 1 * *" (1st of each month at midnight).   Resets buildCreditsUsed=0 for all users with active subscriptions.   Verified by: direct job invocation in test, then checking DB values.  Criterion 7.5: After a successful Stripe checkout.session.completed webhook,   the user's subscription record has status=active, endsAt is set correctly,   and their build credits are allocated (buildCreditsUsed=0 in UserAiSettings   or equivalent per DOC2).  ---  ## Requirement 8 — Invoice Download  Criterion 8.1: GET /api/v1/billing/invoice/:transactionId returns a PDF   invoice for the given transaction.   The PDF contains: WebSwiftAI platform name, transaction date, user name   and email, plan name, amount, transaction ID, and payment gateway.   Returns 404 if transaction not found or does not belong to the user.   Returns 403 if the transaction belongs to a different user.   Content-Type: application/pdf.  ---  ## Requirement 9 — Regression: Sprint 1 & 2 Still Work  Criterion 9.1: All Sprint 1 regression checks still pass. Criterion 9.2: All Sprint 2 regression checks still pass. Criterion 9.3: pnpm turbo build exits with code 0 (zero TypeScript errors). Criterion 9.4: docker compose ps shows all 5 services healthy. 

STEP 2 — WRITE specs/sprint-3/design.md

This file defines HOW Sprint 3 is built: tech choices, file layout, data shapes, component structure, and integration patterns.

Structure of design.md

Section 1 — New Packages

List every new npm package Sprint 3 adds. For each package, state: the package name, version, which workspace it belongs to (api, web, or shared), and WHY it is needed. No package should be added without a concrete reason.

Required packages to document (verify exact version and workspace from DOC1/DOC11):

API workspace (apps/api/package.json):   "stripe": "^17.x"              — Stripe server SDK for checkout sessions, webhooks, portal   "paypal-rest-sdk": latest       — OR "@paypal/checkout-server-sdk": "^1.x"                                     (verify which DOC7 specifies — do not guess)   "@pdf-lib/core" OR "pdfkit": "^0.x"  — PDF generation for invoice download                                     (pick whichever is already in DOC11 — if neither,                                      justify your choice explicitly)  Web workspace (apps/web/package.json):   "@stripe/stripe-js": "^4.x"   — Stripe.js for redirectToCheckout on frontend   NOTE: PayPal frontend uses @paypal/paypal-js if needed for PayPal JS SDK buttons         or uses server-side redirect. Check DOC8 for which approach is specified. 

If DOC7 or DOC11 specifies different packages than the above, use what the docs say. Quote the source document and section.

Section 2 — File Map (Sprint 3 Files Only)

List every file that Sprint 3 creates or modifies. Format:

NEW FILES: apps/api/src/modules/plans/   plans.routes.ts       [Ref: DOC11 §Sprint3, DOC3 Group 14]   plans.controller.ts   [Ref: DOC11, DOC3 Group 14]   plans.service.ts      [Ref: DOC11, DOC12 Module 1.3.1]  apps/api/src/modules/plugins/   plugins.routes.ts     [Ref: DOC11 §Sprint3, DOC3 Group 17]   plugins.controller.ts [Ref: DOC11]   plugins.service.ts    [Ref: DOC11, DOC12 Module 1.3.2]   plugin-manager.ts     [Ref: DOC7 §7.3 PluginManager]  apps/api/src/modules/billing/   billing.routes.ts     [Ref: DOC11, DOC3 Group 9]   billing.controller.ts [Ref: DOC11]   billing.service.ts    [Ref: DOC11, DOC12 Module 1.3.3–1.3.5]  apps/api/src/modules/billing/gateways/   stripe.gateway.ts     [Ref: DOC7 §7.2 Stripe Plugin, DOC12 Module 1.3.3]   paypal.gateway.ts     [Ref: DOC7 §7.2 PayPal Plugin, DOC12 Module 1.3.4]   bank-transfer.gateway.ts [Ref: DOC7 §7.2 Bank Transfer Plugin, DOC12 Module 1.3.5]   gateway.interface.ts  [Ref: DOC7 §7.1 PaymentGatewayPlugin interface]  apps/api/src/modules/webhooks/   webhooks.routes.ts    [Ref: DOC11, DOC3 Group 12]   webhooks.controller.ts [Ref: DOC11]   stripe.webhook.ts     [Ref: DOC12 Module 1.3.3]   paypal.webhook.ts     [Ref: DOC12 Module 1.3.4]  apps/api/src/middleware/   planEnforcement.ts    [Ref: DOC12 Module 1.3.6, requirements.md §7]  apps/api/src/jobs/   resetBuildCredits.job.ts [Ref: DOC6 resetBuildCreditsJob, DOC12 Module 1.3.6]  apps/web/app/(dashboard)/dashboard/billing/   page.tsx              [Ref: DOC14 Page 12, Stitch: billing/screen.png]   layout.tsx            (if needed)  apps/web/app/(dashboard)/dashboard/billing/plans/   page.tsx              [Ref: DOC14 Page 13, Stitch: plans/screen.png]  apps/web/app/(admin)/admin/plans/   page.tsx              [Ref: DOC14 Page 21, Stitch: admin_plans/screen.png]  apps/web/app/(admin)/admin/plugins/   page.tsx              [Ref: DOC14 Page 26, Stitch: admin_plugins/screen.png]  apps/web/app/(admin)/admin/subscriptions/   page.tsx              [Ref: DOC14 Page 24, Stitch: admin_subscriptions/screen.png]  apps/web/app/(admin)/admin/transactions/   page.tsx              [Ref: DOC14 Page 25, Stitch: admin_transactions/screen.png]  apps/web/components/billing/   PlanCard.tsx          [Ref: DOC14 Page 13 plan card spec, DOC13 component patterns]   BillingTransactionTable.tsx [Ref: DOC14 Page 12 transaction table]   GatewaySelector.tsx   [Ref: DOC14 Page 13 gateway selector — shows available gateways]   CreditDisplay.tsx     [Ref: DOC14 billing page credit bar]   InvoiceDownloadButton.tsx [Ref: requirements.md §8] 

Cross-check every file against DOC11 §Sprint3. If DOC11 lists a file that is not in the above list, add it. If it lists a different path, use DOC11's path. DOC11 is the authority on file locations.

MODIFIED FILES (list which Sprint 1/2 files are touched and why):

apps/api/src/index.ts   — register plans.routes, plugins.routes, billing.routes, webhooks.routes apps/web/app/(dashboard)/dashboard/layout.tsx   — add "Billing" nav item to sidebar (if not already present from DOC14 Page 12 sidebar spec) 

Section 3 — Database Models Used in Sprint 3

Do NOT create any new models. All 29 models already exist. List the models Sprint 3 reads from or writes to, with which fields are touched, citing the exact model section from DOC2.

Plan            [DOC2 §Plan model]   Fields written: name, slug, monthlyPrice, yearlyPrice, maxProjects,                   maxBuildsPerMonth, maxStorageMb, features, isActive, order   Fields read:    all  Subscription    [DOC2 §Subscription model]   Fields written: userId, planId, gateway, status, endsAt, stripeSubscriptionId,                   stripeCustomerId, paypalSubscriptionId   Fields read:    all  Transaction     [DOC2 §Transaction model]   Fields written: userId, planId, amount, currency, gateway, status,                   reference, gatewayTransactionId, metadata   Fields read:    all  Plugin          [DOC2 §Plugin model]   Fields written: status, config (encrypted JSON)   Fields read:    all  PlanTemplate    [DOC2 §PlanTemplate model — @@map("plan_template")]   Fields read:    planId, templateId (used in plan detail display)  BuildCreditUsage [DOC2 §BuildCreditUsage model]   Fields written: userId, projectId, creditsUsed, model, provider   Fields read:    all (for credit aggregation) 

If DOC2 shows any field with a different name than what you wrote above, use DOC2's exact field name. Quote the model spec.

Section 4 — Payment Gateway Architecture

Document the gateway abstraction pattern that Sprint 3 builds.

// gateway.interface.ts — [Ref: DOC7 §7.1] // Reproduce the exact interface from DOC7. Do not add fields. // Quote DOC7 section and content here.  // PluginManager pattern — [Ref: DOC7 §7.3] // Document the loadPlugin, getActivePaymentGateways, getDefaultGateway methods. // Show how the PluginManager reads the Plugin table from DB to determine // which gateways are active.  // Config decryption pattern // Plugin config is stored encrypted in DB (same AES-256-GCM as Sprint 2). // When PluginManager loads a plugin, it decrypts the config using the // same decrypt() utility from Sprint 2. // Document the exact decrypt() import path. 

Section 5 — Stripe Integration Design

Stripe Checkout Session flow:   1. User clicks "Subscribe" on /dashboard/billing/plans   2. Frontend POSTs to /api/v1/billing/subscribe/:planId with { gateway: "stripe" }   3. API creates Stripe Checkout Session with:      - price_id: mapped from plan.stripeProductId or via price lookup        NOTE: Stripe price mapping strategy — document how planId maps to a        Stripe price. Options:        a) Admin stores stripe_price_id per plan (add to Plan.features JSON)        b) Create Stripe price on-the-fly per checkout        c) Use a separate PlanTemplate record        Reference DOC2 and DOC3 to determine which approach is specified.        If not specified, choose approach (a) and document the decision.      - success_url: STRIPE_SUCCESS_URL env var      - cancel_url: STRIPE_CANCEL_URL env var      - customer_email: user.email      - client_reference_id: userId (used in webhook to identify user)      - metadata: { userId, planId }   4. API returns { checkoutUrl } to frontend   5. Frontend redirects to checkoutUrl via window.location.href  Webhook security:   - POST /api/v1/webhooks/stripe must NOT use express.json() middleware   - Must use express.raw({ type: "application/json" }) for the raw body   - Signature verified with stripe.webhooks.constructEvent(rawBody, sig, secret)   - IF signature invalid: return 400 immediately, log attempt   - All webhook handlers wrapped in try/catch — failed handlers return 200     (Stripe retries on non-200, avoid retry storms)  Webhook events handled:   checkout.session.completed:     - Extract userId from metadata.userId     - Extract planId from metadata.planId     - Create Subscription { userId, planId, gateway:"stripe", status:"active",         stripeCustomerId: session.customer,         stripeSubscriptionId: session.subscription,         endsAt: calculate from plan interval }     - Create Transaction { status:"completed", gateway:"stripe",         gatewayTransactionId: session.payment_intent }    invoice.paid:     - Find Subscription by stripeSubscriptionId     - Extend endsAt by plan interval     - Upsert Transaction as completed    invoice.payment_failed:     - Find Subscription by stripeSubscriptionId     - Set status="past_due"     - (Email notification deferred to Sprint 6)    customer.subscription.deleted:     - Find Subscription by stripeSubscriptionId     - Set status="cancelled"  Stripe Customer Portal:   - Create portal session with { customer: user.stripeCustomerId, return_url }   - return_url = /dashboard/billing   - Returns { portalUrl } 

Section 6 — PayPal Integration Design

PayPal Orders API flow (one-time payment):   1. POST /api/v1/billing/paypal/create-order      - Creates PayPal order via Orders API v2      - intent: CAPTURE      - purchase_units: [{ amount: { currency_code: "USD", value: plan.monthlyPrice } }]      - Returns { orderId, approveUrl } where approveUrl is the "approve" HATEOAS link    2. User approves on PayPal.com then returns to frontend    3. POST /api/v1/billing/paypal/capture-order { orderId }      - Captures the order via Orders API      - On success: creates Subscription + Transaction in DB      - Returns { success: true, subscriptionId }  PayPal webhook verification:   - POST /api/v1/webhooks/paypal   - Verify using PayPal's verify-webhook-signature REST API   - Required headers: PAYPAL-AUTH-ALGO, PAYPAL-CERT-URL, PAYPAL-TRANSMISSION-ID,     PAYPAL-TRANSMISSION-SIG, PAYPAL-TRANSMISSION-TIME   - Events handled:     PAYMENT.CAPTURE.COMPLETED → mark Transaction as completed     BILLING.SUBSCRIPTION.CANCELLED → set Subscription status=cancelled  PayPal mode:   - PAYPAL_MODE=sandbox in .env for testing   - API base URL: sandbox = https://api-m.sandbox.paypal.com                   live    = https://api-m.paypal.com 

Section 7 — Bank Transfer Flow Design

Initiation:   POST /api/v1/billing/bank-transfer/initiate { planId }   - Reads bank_transfer plugin config (bank_name, account_number, instructions_template)   - Generates unique reference: WSA-{YYYYMMDD}-{crypto.randomBytes(3).toString("hex").toUpperCase()}   - Creates Transaction { status:"pending", gateway:"bank_transfer", reference }   - Returns { transactionId, bankName, accountNumber, reference, instructions }   - Note: instructions is the template with {amount}, {reference}, {planName} substituted  Admin approval:   POST /api/v1/admin/transactions/:id/approve   - Finds Transaction by id, checks status===pending   - Sets Transaction status=completed   - Creates or reactivates Subscription for the user   - Triggers subscription_confirmed email (Nodemailer via email service)     Email contains: plan name, start date, end date   - Returns 200    POST /api/v1/admin/transactions/:id/reject   - Sets Transaction status=failed   - Triggers subscription_rejected email   - Returns 200  UI flow for bank transfer on /dashboard/billing/plans:   1. User selects plan, selects "Bank Transfer" gateway in GatewaySelector   2. Clicks Subscribe → POST /billing/bank-transfer/initiate   3. Response shown as a confirmation modal:      "Transfer {amount} to account {accountNumber}       Reference code: WSA-20240315-A1B2C3       Instructions: {bank config instructions}"   4. User shown "Pending admin approval" badge on /dashboard/billing 

Section 8 — Plan Enforcement Middleware Design

// apps/api/src/middleware/planEnforcement.ts // [Ref: DOC12 Module 1.3.6, requirements.md §7]  // How it works: // 1. Reads req.user.id (set by authMiddleware in Sprint 1) // 2. Fetches user's active Subscription + Plan from DB // 3. Fetches build credit usage aggregate from BuildCreditUsage table // 4. Checks the specific limit  // requireActiveSubscription //   - If no active subscription: return 402 //     { error: { code: "billing/no-active-subscription", //                message: "Subscribe to a plan to use this feature", //                upgradeUrl: "/dashboard/billing/plans" } }  // checkProjectLimit //   - Counts user's projects (Project model, where userId=req.user.id, not deleted) //   - If count >= plan.maxProjects AND plan.maxProjects !== -1: return 402 //     { error: { code: "billing/project-limit-reached", limit: plan.maxProjects } }  // checkBuildCredits(creditsRequired: number) //   - Aggregates sum of BuildCreditUsage.creditsUsed for this user in current month //   - If used + creditsRequired > plan.maxBuildsPerMonth AND maxBuildsPerMonth !== -1: //     return 402 { error: { code: "billing/insufficient-credits", //                           remaining, required: creditsRequired } } //   - If user has usingOwnKey=true in UserAiSettings: SKIP this check entirely 

Section 9 — Frontend Component Designs

Document the visual spec for each Sprint 3 frontend component. For each component, cite the Stitch file and DOC14 page section.

9.1 PlanCard.tsx

[Ref: DOC14 Page 13, Stitch: plans/screen.png]  Props: plan: Plan, isCurrentPlan: boolean, billingInterval: "monthly"|"yearly",        onSubscribe: (planId: string) => void  Structure:   - Plan name (heading)   - Price display: shows monthlyPrice or yearlyPrice based on billingInterval     with "/month" or "/year" label   - Yearly discount badge: if billingInterval=yearly, show     "Save {X}%" badge where X = ((monthly*12 - yearly)/monthly*12)*100   - Feature list: render plan.features keys as checkmark badges   - Subscribe button:     - Disabled + "Current Plan" text if isCurrentPlan     - Disabled + "Downgrade" text if this plan costs less than current     - "Subscribe" or "Upgrade" text otherwise   - Highlight most popular plan with a visual ring or badge     (check DOC14 for which plan is marked "popular") 

9.2 GatewaySelector.tsx

[Ref: DOC14 Page 13 — gateway selection section]  Props: selected: string, onChange: (gateway: string) => void,        availableGateways: { slug: string, name: string, logo: string }[]  Structure:   - Only renders if availableGateways.length > 1   - If only one gateway active: skip this component, use that gateway automatically   - Shows radio-button style cards for each active gateway   - Stripe card shows Stripe logo   - PayPal card shows PayPal logo   - Bank Transfer card shows bank icon 

9.3 CreditDisplay.tsx

[Ref: DOC14 Page 12 — credits section, billing/screen.png]  Props: remaining: number, total: number, usingOwnKey: boolean  Structure:   - If usingOwnKey=true: show "Using your own API key — unlimited credits"     with a green badge   - Otherwise: show a progress bar     - Width: (remaining/total)*100%     - Color: green if remaining > 50%, amber if 20–50%, red if <20%     - Label: "{remaining} / {total} build credits remaining"     - Below bar: "Resets on {1st of next month}" 

9.4 Admin Plans Page (/admin/plans)

[Ref: DOC14 Page 21, Stitch: admin_plans/screen.png, DOC13 §5.4 DataTable]  Layout:   - Page header: "Plans" title + "Create Plan" button (right aligned)   - DataTable columns:     Name | Slug | Monthly Price | Yearly Price | Max Projects |     Max Builds/Month | Status | Actions   - Row actions: Edit (opens modal), Delete (disabled if has subscribers)   - Drag-to-reorder rows (visual drag handle column on left)   - Empty state: "No plans yet. Create your first plan."  Create/Edit Plan modal:   - Fields: Name, Slug (auto-generated from name, editable),     Monthly Price, Yearly Price, Max Projects (-1 = unlimited),     Max Builds per Month (-1 = unlimited), Max Storage (MB),     Features (JSON editor or key-value builder), Is Active toggle   - Save / Cancel buttons 

9.5 Admin Plugins Page (/admin/plugins)

[Ref: DOC14 Page 26, Stitch: admin_plugins/screen.png]  Layout:   - Page header: "Payment Plugins"   - 3 plugin cards in a grid (one per gateway)   - Each card:     Logo + Name     Status badge: Active (green) | Inactive (gray)     Short description     "Configure" button → opens settings drawer/modal     Enable/Disable toggle    Configure Stripe modal:     Fields: Publishable Key, Secret Key (masked), Webhook Secret (masked)     Save button calls PUT /api/v1/admin/plugins/stripe/config     After save: if all required fields present, show "Activate" button    Configure PayPal modal:     Fields: Client ID, Client Secret (masked), Mode (sandbox/live radio)     Save → PUT /api/v1/admin/plugins/paypal/config    Configure Bank Transfer modal:     Fields: Bank Name, Account Number, Account Holder Name,             Routing/SWIFT, Instructions Template (textarea)     Instructions Template placeholders: {amount}, {reference}, {planName}     Save → PUT /api/v1/admin/plugins/bank_transfer/config 

Section 10 — Invoice PDF Design

PDF generated server-side using pdfkit (or pdf-lib — reference DOC11). Content layout:   Line 1: "WebSwiftAI" (platform name from SystemSetting app_name)   Line 2: "Invoice"   Gap   Invoice #: transaction.id (truncated to 8 chars uppercase)   Date: transaction.createdAt formatted as "March 15, 2024"   Gap   Bill To: user.name / user.email   Gap   Description: "{plan.name} — {interval} subscription"   Amount: {transaction.amount} {transaction.currency}   Gateway: {transaction.gateway}   Gap   Status: PAID (green text) or PENDING or FAILED   Gap   "Thank you for your business."  File name in Content-Disposition header:   invoice-{transaction.id}-{YYYYMMDD}.pdf 

Section 11 — resetBuildCredits Cron Job Design

[Ref: DOC6 resetBuildCreditsJob, DOC12 Module 1.3.6]  File: apps/api/src/jobs/resetBuildCredits.job.ts Schedule: "0 0 1 * *" — 1st of every month at midnight UTC Queue: 'cron' (same BullMQ queue as other cron jobs)  What it does:   1. Finds all users with Subscription.status=active   2. For each user: delete their BuildCreditUsage records for the previous month      OR reset a counter field (check DOC2 for which approach is used)   3. Logs to CronLog table: { jobName: "resetBuildCredits", status, affectedCount }   4. If any user fails: continue to next (do not abort entire job)  Test method: invoke job function directly (without cron scheduler)   then verify via psql that records were reset. 

Section 12 — Code Integrity Rules

Sprint 3 adds payment gateway integrations. These critical rules must be respected throughout:

NEVER log Stripe secret keys, PayPal client secrets, or webhook secrets anywhere.

Plugin config sensitive fields must be encrypted before DB write and decrypted only inside the gateway class, never returned to frontend raw.

Stripe webhook handler must use raw body — if express.json() processes the body first, signature validation will always fail.

PayPal and Stripe webhook handlers must return 200 for unknown events (not 400) — returning 400 causes retry storms.

planEnforcement middleware must NEVER block admin users — always check req.user.role === "admin" and skip enforcement for admins.

No hardcoded prices anywhere — all prices come from DB Plan records.

All monetary amounts stored in DB as integers (cents) or as Decimal per DOC2 — do not store as floats.

STEP 3 — WRITE specs/sprint-3/tasks.md

This is the most critical file. It tells KIRO exactly what to build and in what order.

Non-negotiable task format

Every task must follow this exact format. Any task missing VERIFY or DONE WHEN sections will be rejected immediately:

## T-{N}: {Task Title} Module: {module id and name} Ref: {DOC number, section}  ### IMPLEMENT {Bullet list of exactly what to create or modify.  Every file mentioned must be in the File Map (design.md §2).  No new files may appear here that are not in the File Map.}  ### VERIFY {Exact commands to run or browser actions to perform.  Every VERIFY step must have an EXPECTED output.  Use curl for API checks, psql for DB checks, browser steps for UI.}  ### DONE WHEN {Numbered checklist. Each item is a boolean — it either is true or is not.} 

Task Ordering Rules

Tasks MUST be ordered so that dependencies are satisfied before the dependent task begins. The correct order for Sprint 3 is:

T-01 — Register new routes in apps/api/src/index.ts T-02 — Create gateway.interface.ts and PluginManager T-03 — Admin Plans API (Module 1.3.1) T-04 — Admin Plans page /admin/plans (Module 1.3.1) T-05 — Plugin System API (Module 1.3.2) — depends T-02 T-06 — Admin Plugins page /admin/plugins (Module 1.3.2) T-07 — Stripe gateway class + Stripe webhook (Module 1.3.3) — depends T-02 T-08 — Billing API endpoints (Module 1.3.3) — depends T-07 T-09 — Billing page /dashboard/billing (Module 1.3.3) — depends T-08 T-10 — Plans page /dashboard/billing/plans — depends T-08 T-11 — PayPal gateway class + PayPal webhook (Module 1.3.4) — depends T-02 T-12 — PayPal billing endpoints (Module 1.3.4) — depends T-11 T-13 — Bank transfer gateway class (Module 1.3.5) — depends T-02 T-14 — Bank transfer billing endpoints (Module 1.3.5) — depends T-13 T-15 — Admin subscriptions page (Module 1.3.5) T-16 — Admin transactions page + approve/reject (Module 1.3.5) T-17 — planEnforcement middleware (Module 1.3.6) T-18 — resetBuildCredits cron job (Module 1.3.6) T-19 — Invoice PDF download (requirements.md §8) T-20 — Sprint regression check 

Critical VERIFY Patterns for Sprint 3

Every task's VERIFY section must include patterns like these. Copy these patterns into the appropriate tasks:

For Stripe webhook:

# Step 1: Check Stripe plugin is seeded and inactive psql -h localhost -U webswiftai -d webswiftai_dev \   -c "SELECT slug, status, config FROM plugins WHERE slug='stripe';" # EXPECTED: status=inactive, config={}  # Step 2: Configure Stripe via API ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \   -H "Content-Type: application/json" \   -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \   | jq -r '.data.accessToken')  curl -s -X PUT http://localhost:4000/api/v1/admin/plugins/stripe/config \   -H "Authorization: Bearer $ADMIN_TOKEN" \   -H "Content-Type: application/json" \   -d '{"publishableKey":"pk_test_xxx","secretKey":"sk_test_xxx","webhookSecret":"whsec_xxx"}' # EXPECTED: { success: true }  # Step 3: Verify config is stored encrypted in DB psql -h localhost -U webswiftai -d webswiftai_dev \   -c "SELECT config FROM plugins WHERE slug='stripe';" # EXPECTED: config value is NOT plain text — must contain encrypted ciphertext  # Step 4: Activate Stripe plugin curl -s -X POST http://localhost:4000/api/v1/admin/plugins/stripe/activate \   -H "Authorization: Bearer $ADMIN_TOKEN" # EXPECTED: { success: true }  # Step 5: Verify status in DB psql -h localhost -U webswiftai -d webswiftai_dev \   -c "SELECT status FROM plugins WHERE slug='stripe';" # EXPECTED: status=active 

For Stripe webhook signature (cannot be fully tested without Stripe CLI):

# Install Stripe CLI if not present: https://stripe.com/docs/stripe-cli # Then: stripe listen --forward-to localhost:4000/api/v1/webhooks/stripe  # In another terminal, trigger a test event: stripe trigger checkout.session.completed  # EXPECTED in webhook logs: "200 OK" # EXPECTED in DB: psql -h localhost -U webswiftai -d webswiftai_dev \   -c "SELECT status, gateway FROM subscriptions ORDER BY created_at DESC LIMIT 1;" # EXPECTED: row with status=active, gateway=stripe 

For plan enforcement middleware:

# Get user token (non-admin user) USER_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \   -H "Content-Type: application/json" \   -d '{"email":"user@webswiftai.local","password":"user123!"}' \   | jq -r '.data.accessToken')  # Test endpoint protected by requireActiveSubscription # (Use an endpoint that will have this guard in Sprint 4 — for now test directly) curl -s -X GET http://localhost:4000/api/v1/projects \   -H "Authorization: Bearer $USER_TOKEN" # NOTE: If this endpoint is not yet in Sprint 3, test the middleware by calling # a test-only route that uses the guard. Document which route tests it.  # After subscribing user to a plan: psql -h localhost -U webswiftai -d webswiftai_dev \   -c "INSERT INTO subscriptions (id, user_id, plan_id, status, ends_at)       VALUES (gen_random_uuid(), '{userId}', '{freePlanId}', 'active',               NOW() + INTERVAL '30 days');" # Then retry the request — EXPECTED: 200 (no longer blocked) 

For invoice PDF:

USER_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \   -H "Content-Type: application/json" \   -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \   | jq -r '.data.accessToken')  # Get a transaction ID first TX_ID=$(psql -h localhost -U webswiftai -d webswiftai_dev \   -t -c "SELECT id FROM transactions LIMIT 1;" | tr -d ' ')  # Download invoice curl -s -o /tmp/test-invoice.pdf \   -H "Authorization: Bearer $USER_TOKEN" \   http://localhost:4000/api/v1/billing/invoice/$TX_ID  # Verify it's a real PDF file /tmp/test-invoice.pdf # EXPECTED: /tmp/test-invoice.pdf: PDF document, version 1.x 

For resetBuildCredits cron job:

# Seed some BuildCreditUsage records for admin user psql -h localhost -U webswiftai -d webswiftai_dev -c "   INSERT INTO build_credit_usage (id, user_id, project_id, credits_used, model, provider, created_at)   SELECT gen_random_uuid(), u.id, p.id, 10, 'gpt-4o', 'openai', NOW()   FROM users u   JOIN projects p ON p.user_id = u.id   WHERE u.email = 'admin@webswiftai.local'   LIMIT 1;"  # Verify records exist psql -h localhost -U webswiftai -d webswiftai_dev \   -c "SELECT COUNT(*) FROM build_credit_usage;" # EXPECTED: count > 0  # Invoke the job directly (not via scheduler) # This should be a named export that can be called in a test script: cd webswiftai && node -e "   require('ts-node/register');   const { runResetBuildCreditsJob } = require('./apps/api/src/jobs/resetBuildCredits.job');   runResetBuildCreditsJob().then(() => {     console.log('Job complete');     process.exit(0);   }); "  # Verify records were reset/deleted psql -h localhost -U webswiftai -d webswiftai_dev \   -c "SELECT COUNT(*) FROM build_credit_usage;" # EXPECTED: 0 (or whatever the reset logic produces per DOC2)  # Verify CronLog entry was created psql -h localhost -U webswiftai -d webswiftai_dev \   -c "SELECT job_name, status, created_at FROM cron_logs ORDER BY created_at DESC LIMIT 1;" # EXPECTED: job_name=resetBuildCredits, status=completed 

Full Tasks List

Write every task from T-01 to T-20 in full, following the exact format above. For each task:

IMPLEMENT section: lists every file created or modified with exact paths from design.md §2

VERIFY section: includes at minimum 3 verifiable checks with expected outputs

DONE WHEN section: 4-8 numbered boolean criteria

Specific requirements for each task's DONE WHEN:

T-01 DONE WHEN:

All 4 new route groups are registered in index.ts

curl http://localhost:4000/api/v1/admin/plans returns 401 (not 404)

curl http://localhost:4000/api/v1/billing/plans returns 200 (public endpoint)

pnpm turbo build exits 0

T-03 (Admin Plans API) DONE WHEN:

POST /admin/plans creates plan in DB

GET /admin/plans returns array ordered by plan.order field

DELETE /admin/plans/:id with active subscribers returns 400 billing/plan-has-subscribers

PUT /admin/plans/reorder updates order fields in correct sequence

Slug uniqueness enforced (POST with duplicate slug returns 400)

T-05 (Plugin System API) DONE WHEN:

GET /admin/plugins returns 3 plugins

Stripe config saved encrypted (DB shows ciphertext, not plain text)

Activate with incomplete config returns 400 plugin/config-incomplete

Deactivate sets status=inactive in DB

getActivePaymentGateways() returns only status=active plugins

T-07 (Stripe gateway + webhook) DONE WHEN:

POST /billing/subscribe/:planId returns { checkoutUrl } with valid https://checkout.stripe.com URL

Webhook endpoint returns 400 on invalid signature

Webhook endpoint returns 200 on valid test event

checkout.session.completed creates Subscription + Transaction in DB

Raw body is used for webhook (not parsed JSON)

T-11 (PayPal gateway + webhook) DONE WHEN:

POST /billing/paypal/create-order returns { orderId, approveUrl }

approveUrl is a valid https://www.sandbox.paypal.com URL

Webhook verification rejects tampered payloads

PAYMENT.CAPTURE.COMPLETED creates Transaction record in DB

T-14 (Bank transfer endpoints) DONE WHEN:

POST /billing/bank-transfer/initiate creates Transaction with status=pending

Reference code format is WSA-{YYYYMMDD}-{6chars}

Approve sets Transaction status=completed and creates Subscription

Reject sets Transaction status=failed

Double-approve returns 400 billing/already-processed

T-17 (planEnforcement) DONE WHEN:

requireActiveSubscription blocks user with no subscription (returns 402)

requireActiveSubscription passes for user with active subscription

checkProjectLimit blocks at plan.maxProjects threshold

checkBuildCredits passes for user with usingOwnKey=true regardless of credit balance

Admin role bypasses all enforcement checks

T-18 (resetBuildCredits job) DONE WHEN:

Job function exported and runnable directly

Running job resets credits for all active subscribers

CronLog entry created with status=completed

Job is registered in BullMQ scheduler with correct cron expression

T-19 (Invoice PDF) DONE WHEN:

GET /billing/invoice/:id returns Content-Type: application/pdf

PDF file is valid (file command confirms)

Returns 404 for nonexistent transaction

Returns 403 for transaction belonging to a different user

STEP 4 — OUTPUT VERIFICATION

After writing all three files, perform this self-check before submitting. Do NOT submit until every item below is CONFIRMED.

SELF-CHECK A — Scope boundary   [ ] No Sprint 4 features in any file (no Project model writes,       no AI service calls, no Socket.io business events)   [ ] No Sprint 6 features (no email templates beyond billing confirmation,       no referral system, no notifications)   [ ] No new Prisma models defined (all 29 models already exist)   [ ] No new migrations unless explicitly required by Sprint 3  SELF-CHECK B — VERIFY step completeness   [ ] Every task has at least 3 VERIFY steps with EXPECTED outputs   [ ] At least one DB check (psql) per task that writes to the database   [ ] No task says "manually test" without a specific UI step described   [ ] Token single-use for Stripe/PayPal webhooks tested (cannot use curl alone       for Stripe webhook — Stripe CLI or equivalent required)  SELF-CHECK C — Reference traceability   [ ] Every file in tasks.md IMPLEMENT exists in design.md §2 File Map   [ ] Every design.md section cites a DOC number and section   [ ] Every requirement in requirements.md has a "Criterion N.M" label   [ ] No field names invented — all come from DOC2 models  SELF-CHECK D — Stitch coverage   [ ] All 6 Sprint 3 Stitch folders referenced in tasks and design   [ ] admin_plans/ → T-04 VERIFY includes visual comparison with screen.png   [ ] admin_plugins/ → T-06 VERIFY includes visual comparison   [ ] billing/ → T-09 VERIFY includes visual comparison   [ ] plans/ → T-10 VERIFY includes visual comparison   [ ] admin_subscriptions/ → T-15 VERIFY includes visual comparison   [ ] admin_transactions/ → T-16 VERIFY includes visual comparison  SELF-CHECK E — Security   [ ] Stripe webhook uses raw body (not express.json())   [ ] Plugin sensitive config stored encrypted in DB   [ ] planEnforcement admin bypass documented and implemented   [ ] No monetary amounts stored as floats   [ ] Webhook handlers return 200 for unknown events  SELF-CHECK F — Sprint 1 & 2 regression   [ ] tasks.md ends with T-20 regression check task   [ ] T-20 VERIFY re-runs login, /health, /me, pnpm turbo build   [ ] No Sprint 1 or Sprint 2 files deleted or broken  SELF-CHECK G — Model count   [ ] requirements.md references 29 models (not 25 — the old incorrect count)   [ ] No new model created in Sprint 3 specs  SELF-CHECK H — PayPal sandbox   [ ] requirements.md states PayPal must work in sandbox mode for testing   [ ] design.md shows how PAYPAL_MODE=sandbox switches the API base URL 

SPRINT 3 OUT OF SCOPE — NEVER INCLUDE THESE

❌ Project creation, project listing, builder UI → Sprint 4 ❌ AI service endpoints or Socket.io events → Sprint 4 ❌ Site preview, publishing, custom domains, SSL → Sprint 5 ❌ Referral system, referral credit transactions → Sprint 6 ❌ In-app notifications → Sprint 6 ❌ Email templates beyond billing confirmation + rejection → Sprint 6 ❌ Admin languages, admin cron jobs UI → Sprint 6 ❌ Supabase, Firebase, team management → Phase 2 ❌ Revenue analytics deep-dive → Phase 2 ❌ Any new Socket.io event types → Sprint 4 ❌ Prisma migrations (unless a field is discovered genuinely missing from DOC2) 

FINAL INSTRUCTION TO KIRO

You are writing three spec files, not code. Every line you write must trace back to a source document. If you cannot find a fact in the documents listed in STEP 0, you have two options: (a) mark it UNVERIFIED with the exact question, or (b) omit it.

You may NOT invent field names, table names, event names, endpoint paths, or package names. Those all come from the documents.

Do NOT start writing until you have opened and read every file listed in STEP 0. Quote at least three source documents in your opening summary before writing the first spec file.

When done, produce the confirmation line: "SPRINT 3 SPECS COMPLETE — requirements.md: N lines, design.md: M lines, tasks.md: P lines. Self-check: A✓ B✓ C✓ D✓ E✓ F✓ G✓ H✓"





---- Always validate the prompt before writeing code . never assume anything or trust blindly. we have source of truth in the codebase and docs. not our thoughts . Dont write anything until I read your review and give explicit permission/ 