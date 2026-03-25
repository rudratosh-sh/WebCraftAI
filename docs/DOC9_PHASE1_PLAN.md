# DOCUMENT 9 — PHASE 1 IMPLEMENTATION PLAN

## Goal
Complete feature parity with Webby. Every feature found in the intelligence scan must work.
Target: 10–12 weeks solo developer.

## Sprint 1 (Week 1–2): Foundation

Deliverable: `docker compose up` runs all services, auth works end-to-end.

```
Infrastructure:
  [ ] Turborepo monorepo init with apps/web, apps/api, packages/ai-service, packages/shared-types
  [ ] Docker Compose: postgres, redis, web, api, ai-service
  [ ] .env.example with all variables from DOC1 section 1.3
  [ ] TypeScript strict mode in all packages
  [ ] ESLint + Prettier shared config

Database:
  [ ] Prisma schema from DOC2 — all models
  [ ] Run migrations: npx prisma migrate dev
  [ ] Seed data: npx prisma db seed (admin user, plans, providers, templates)

Auth (apps/api):
  [ ] POST /api/v1/auth/register — bcrypt password, JWT issue
  [ ] POST /api/v1/auth/login
  [ ] POST /api/v1/auth/refresh
  [ ] POST /api/v1/auth/logout
  [ ] GET  /api/v1/auth/me
  [ ] JWT middleware (auth.middleware.ts)

Auth (apps/web):
  [ ] NextAuth.js v5 with credentials provider (calls Express API)
  [ ] Login page, Register page
  [ ] Session token stored, passed to API calls
  [ ] Protected route redirect (middleware.ts)
```

## Sprint 2 (Week 3–4): Auth Completion + Admin Core

Deliverable: Full auth flow + admin can manage users and settings.

```
Auth completion:
  [ ] Email verification flow (send email, verify token)
  [ ] Forgot password / reset password
  [ ] Google OAuth (NextAuth + Express API)
  [ ] User profile page (edit name, locale, avatar upload to R2)
  [ ] Change password

Admin panel:
  [ ] Admin layout with sidebar navigation
  [ ] GET /api/v1/admin/stats/overview
  [ ] Admin overview page (stats cards)
  [ ] Users CRUD (list, create, edit, suspend, activate, delete)
  [ ] User impersonation (log in as any user for support) — ImpersonateController
  [ ] System settings (all groups — GET/PUT per group)
  [ ] Settings page (tabbed UI, all 9 tabs)
  [ ] Installer wizard (install/status, install/database, install/admin, install/complete)
  [ ] Admin editable landing page (sections, items, content management) — LandingBuilderController

User AI settings:
  [ ] GET/PUT /api/v1/profile/ai-settings
  [ ] Encrypt/decrypt API keys with AES-256-GCM
  [ ] AI settings page (provider selector, key inputs, sound settings)
```

## Sprint 3 (Week 5–6): Plans, Billing & Subscriptions

Deliverable: Complete billing flow with all 3 payment gateways.

```
Plans:
  [ ] Admin plans CRUD (all limit fields from DOC2)
  [ ] Plan reorder (drag-to-reorder)
  [ ] Plan-template assignment
  [ ] GET /api/v1/billing/plans (public)

Plugin system:
  [ ] PluginManager (DOC7)
  [ ] Stripe plugin — checkout + webhooks + customer portal
  [ ] PayPal plugin — orders + capture + webhooks
  [ ] Bank Transfer plugin — initiate + admin approval
  [ ] Admin plugins page (activate/deactivate/configure)

Billing:
  [ ] POST /api/v1/billing/subscribe/:planId (all 3 gateways)
  [ ] Stripe webhook handler
  [ ] PayPal webhook handler
  [ ] POST /api/v1/billing/portal (Stripe)
  [ ] GET /api/v1/billing/transactions
  [ ] Invoice PDF generation
  [ ] Admin: approve/reject bank transfers
  [ ] Subscription management (cancel, extend)
  [ ] Plan enforcement middleware (project limits, credit limits)
  [ ] Build credit system (deduction on build complete, monthly reset cron)
  [ ] Admin: manually adjust credits
```

## Sprint 4 (Week 7–8): Projects & Builder Core

Deliverable: Core AI chat + builder working end-to-end.

```
Projects:
  [ ] Projects CRUD (create, list, edit, soft-delete, restore)
  [ ] Project from template
  [ ] R2 file storage setup (upload, serve, delete)
  [ ] File manager UI (upload, browse, delete project assets) — FileManagerController + ProjectFileService

Socket.io:
  [ ] Socket.io server on Express (DOC4)
  [ ] JWT auth middleware for Socket.io
  [ ] session:join / session:leave events
  [ ] All builder emit functions (DOC4 section 4.3)

AI Orchestration Service (packages/ai-service):
  [ ] Express server with X-Server-Key auth
  [ ] All routes from DOC5 section 5.2
  [ ] Workspace init from template ZIP
  [ ] All 11 tool implementations (DOC5 section 5.6)
  [ ] Anthropic provider adapter
  [ ] OpenAI provider adapter (covers DeepSeek, Grok, ZhipuAI)
  [ ] Main orchestration loop (DOC5 section 5.8)
  [ ] npm install + npm run build pipeline
  [ ] Webhook callback to API
  [ ] Conversation history compaction

Builder API (apps/api):
  [ ] POST /api/v1/projects/:id/chat/message (start build)
  [ ] POST /api/v1/projects/:id/build/stop
  [ ] GET  /api/v1/projects/:id/build/status
  [ ] POST /api/v1/webhooks/builder (receive AI service events)
  [ ] Build credit deduction on complete
  [ ] Repeated prompt detection (Jaccard similarity)

Chat UI (apps/web):
  [ ] Chat page layout (split: chat panel + preview)
  [ ] All message type components (DOC8 section 8.3)
  [ ] useBuilderSocket hook
  [ ] useBuilderChat hook
  [ ] Zustand builder store
  [ ] Credit display in chat panel
  [ ] Stop build button
  [ ] Sound notifications (useChatSounds)
  [ ] File attachment in chat (upload to R2, pass URL)

Admin:
  [ ] AI providers CRUD + test connection
  [ ] Builders CRUD
  [ ] Templates CRUD
```

## Sprint 5 (Week 9–10): Preview, Publishing & Domains

Deliverable: Projects can be published and accessed at real URLs.

```
Preview:
  [ ] Build output download from AI service (ZIP)
  [ ] Extract ZIP, inject __APP_CONFIG__ into index.html
  [ ] Store in R2 or local storage
  [ ] Preview iframe component (DOC8 section 8.4)
  [ ] Viewport toggles (desktop/tablet/mobile)
  [ ] Preview inspector (click-to-inspect elements via postMessage)
  [ ] Theme sync (live CSS variable injection into iframe)
  [ ] Thumbnail capture (html2canvas or puppeteer screenshot)

Publishing:
  [ ] POST /api/v1/projects/:id/publish
  [ ] POST /api/v1/projects/:id/unpublish
  [ ] PUT  /api/v1/projects/:id/subdomain
  [ ] Subdomain routing middleware (DOC8 section 8.8)
  [ ] Published site renderer (serve from R2/storage)

Custom domains:
  [ ] Custom domain CRUD
  [ ] DNS verification (A record check)
  [ ] SSL provisioning cron (Let's Encrypt via certbot or acme-client)
  [ ] Nginx config generation for custom domains
  [ ] Domain verification cron job
```

## Sprint 6 (Week 11–12): Polish, GDPR, Referrals & Landing

Deliverable: Production-ready, feature-complete.

```
Referral system:
  [ ] Referral system (codes, tracking, credit transactions, referral page) — ReferralService
  [ ] Referral code generation
  [ ] GET /api/v1/referral/track/:code (click tracking, cookie)
  [ ] Referral on registration (create Referral record)
  [ ] Commission on first paid subscription
  [ ] Referral credits → pay for plan (billing_redemption)
  [ ] Referral credits → build credits (build_credit_conversion)
  [ ] Referral dashboard page

Email notifications (packages/email-templates):
  [ ] All 13 React Email templates from DOC1 folder structure
  [ ] Email service (Resend primary, SMTP fallback)
  [ ] Trigger emails from: subscription events, build events, GDPR events

In-app notifications:
  [ ] UserNotification CRUD
  [ ] Socket.io user:notification event
  [ ] Notification bell component with unread count
  [ ] Mark read / mark all read

GDPR:
  [ ] Cookie consent banner (stores in user_consents)
  [ ] Data export request + processDataExport job
  [ ] Account deletion request + processAccountDeletion job
  [ ] Audit logging (AuditLog on all critical actions)
  [ ] GDPR: data export request flow + scheduled account deletion flow

Multi-language:
  [ ] Language table seeded (10 languages)
  [ ] next-intl or i18next setup
  [ ] Language switcher component
  [ ] RTL support for Arabic
  [ ] Admin language management (enable/disable languages) — AdminLanguageController

Landing page:
  [ ] LandingSection/Content/Item CRUD (admin)
  [ ] Public landing page renders from DB content
  [ ] Admin landing editor

Background jobs (all from DOC6):
  [ ] checkStaleSessions
  [ ] cleanWorkspaces
  [ ] manageSubscriptions
  [ ] resetBuildCredits
  [ ] purgeOldProjects
  [ ] sendRenewalReminders
  [ ] pruneData
  [ ] flushSentryReports
  [ ] Admin cronjobs page (list + logs)

Final:
  [ ] Sentry integration (@sentry/node + @sentry/nextjs)
  [ ] Rate limiting (express-rate-limit)
  [ ] Security headers (helmet)
  [ ] CORS configuration
  [ ] Input validation (zod on all API routes)
  [ ] Lighthouse audit > 80 on published sites
  [ ] Docker Compose production config
```

## Acceptance Criteria

```
Auth:       register → verify email → login → Google OAuth → password reset ✓
Billing:    Stripe checkout → webhook → plan active → portal → cancel ✓
            PayPal order → capture → plan active ✓
            Bank transfer → admin approve → plan active ✓
Builder:    create project → send prompt → see thinking/tools/message in real-time ✓
            own API key bypasses platform credits ✓
            stale sessions auto-detected ✓
Preview:    built site visible in iframe → viewport toggles → inspector ✓
Publishing: subdomain assigned → site publicly accessible ✓
            custom domain → DNS verified → SSL provisioned ✓
Admin:      all CRUD operations work → settings save → cron logs visible ✓
GDPR:       data export downloadable → account deletion with grace period ✓
```

## Deferred to Phase 2

### Firebase Integration
Firebase integration is an optional advanced feature for projects requiring real-time database
capabilities. It depends on per-project Firebase credentials and adds significant complexity.
Evidence: Install/app/Services/FirebaseService.php, ProjectFirebaseController.php
Defer to Phase 2 to maintain Phase 1 scope.

## Phase 2 Feature Registry

Features deferred from Phase 1. Ordered by estimated implementation complexity (low → high).

### Phase 2 UX

- Silent token refresh in `api-client.ts` (15m access tokens with automatic refresh via refreshToken)
- `socket.io-redis-adapter` for horizontal API scaling (sticky sessions)
- Notification preferences page (granular per-event toggles)
- Dark mode system preference detection on first visit (currently defaults to light)
- Mobile builder experience (full-screen chat + preview tab switching)
- Onboarding tour / product walkthrough (first-time user experience)

### Phase 2 Admin Tools

- Admin impersonation audit trail UI (view all impersonation sessions in admin panel)
- Bulk user actions (bulk suspend, bulk credit adjust, bulk plan change)
- Revenue analytics dashboard (MRR trend, churn rate, LTV calculations)
- Admin activity log page (all admin actions across all users)
- Email template preview and test-send from admin panel

### Phase 2 Builder Features

- Firebase integration (per-project Firestore credentials, `dashboard/database/[projectId]` page)
- Click-to-edit mode (click element in preview → AI pre-fills edit prompt)
- Build history timeline (view and restore previous build states)
- Collaborative editing (multiple users on same project via Socket.io presence)
- AI-generated project suggestions on dashboard (personalised based on build history)

### Phase 2 Infrastructure

- `socket.io-redis-adapter` for multi-instance Socket.io (required for horizontal API scaling)
- NFS or S3-FUSE for shared workspace storage across multiple AI service instances
- PgBouncer connection pooling for high-concurrency database access
- CDN integration (Cloudflare in front of Next.js, aggressive static asset caching)
- Workspace storage migration to S3 + CloudFront (serve build output directly from CDN)
- Read replica for analytics queries (separate DB connection for admin stats endpoints)

### Phase 2 Platform Features

- Plugin system v2: third-party plugin marketplace (install plugins from URL)
- White-label mode (custom branding per tenant for SaaS resellers)
- Project export (download full React/Vite source ZIP from dashboard)
- Template marketplace (user-submitted templates with admin approval flow)
- API access for users (personal API tokens to trigger builds programmatically)
- Webhook notifications (user-configurable webhooks on build complete, publish, etc.)

### Decisions Required Before Phase 2

- Token refresh strategy: silent refresh (background fetch) vs. refresh-on-401 (current Phase 1 approach with 7d tokens)
- Workspace storage backend: keep local Docker volume vs. migrate to S3-FUSE for multi-instance support
- Firebase integration scope: full Firestore + Auth support vs. Firestore-only
- Plugin marketplace governance: open submission vs. curated only
- Collaborative editing conflict resolution strategy (OT vs. CRDT vs. last-write-wins)
