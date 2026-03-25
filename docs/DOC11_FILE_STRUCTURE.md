# Document 11: Complete File & Folder Structure
## Version: 1.0
## Based on: DOC1, DOC3, DOC5, DOC8, DOC10, DOC9
## Rule: Every file listed here is the only correct home for that file.
##       Any file created outside this structure requires a DOC11 update first.

---

## SECTION A — Naming Conventions

These conventions apply to every file in the monorepo without exception.

| File Type | Convention | Example |
|---|---|---|
| React page components | PascalCase directory + `page.tsx` | `dashboard/page.tsx` |
| React UI components | `PascalCase.tsx` | `ChatPanel.tsx` |
| API route files | `kebab-case.routes.ts` | `auth.routes.ts` |
| Controller files | `camelCase.controller.ts` | `auth.controller.ts` |
| Service files | `camelCase.service.ts` | `builder.service.ts` |
| BullMQ job files | `camelCase.job.ts` | `resetBuildCredits.job.ts` |
| React hooks | `useCamelCase.ts` | `useBuilderSocket.ts` |
| Type definition files | `camelCase.types.ts` | `builder.types.ts` |
| Interface files | `PascalCase.interface.ts` | `Plugin.interface.ts` |
| Middleware files | `camelCase.middleware.ts` | `auth.middleware.ts` |
| Event emitter files | `camelCase.events.ts` | `builder.events.ts` |
| Plugin implementation | `{slug}.plugin.ts` | `stripe.plugin.ts` |
| Test files | `filename.test.ts` | `auth.service.test.ts` |
| Config files | `camelCase.ts` or standard name | `next.config.ts` |
| Email templates | `kebab-case.tsx` | `subscription-activated.tsx` |
| Zustand stores | `camelCase.store.ts` | `builder.store.ts` |

[Ref: DOC1 — 1.2 Monorepo Structure]

---

## SECTION B — LOCKED FILES

These files must never be modified after initial creation without a formal DOC11 update.
A wrong change to any of these breaks the entire system.

```
webswiftai/turbo.json                          — Turborepo pipeline config
webswiftai/package.json                        — Root workspace definition
webswiftai/pnpm-workspace.yaml                 — pnpm workspace packages list
webswiftai/docker-compose.yml                  — Dev environment definition
webswiftai/docker-compose.prod.yml             — Production environment definition
webswiftai/.github/workflows/deploy.yml        — CI/CD pipeline
apps/api/prisma/schema.prisma                — Database schema (migrations only via prisma migrate)
apps/api/tsconfig.json                       — API TypeScript config
apps/web/tsconfig.json                       — Web TypeScript config
apps/web/middleware.ts                       — Subdomain routing (breaks published sites if changed)
apps/web/next.config.ts                      — Next.js config (output: standalone required)
packages/ai-service/tsconfig.json           — AI service TypeScript config
packages/ai-service/src/constants/protectedFiles.ts  — Protected workspace files list
```

[Ref: DOC1 — 1.2, DOC2 — 2.2, DOC8 — 8.8, DOC10 — 10.3]

---

## SECTION C — Monorepo Root

```
webswiftai/
```

| File | Description | Sprint |
|---|---|---|
| `package.json` | Root workspace — defines workspaces, shared scripts | Sprint 1 |
| `pnpm-workspace.yaml` | pnpm workspace packages: apps/*, packages/* | Sprint 1 |
| `turbo.json` | Turborepo pipeline: build, dev, lint, test tasks | Sprint 1 |
| `.env.example` | All environment variables with descriptions (DOC1 §1.3) | Sprint 1 |
| `.gitignore` | Ignores node_modules, .env, dist, .next, storage/workspaces | Sprint 1 |
| `docker-compose.yml` | Dev: postgres, redis, api, ai-service, web services | Sprint 1 |
| `docker-compose.prod.yml` | Production: same services, no volume mounts, image refs | Sprint 6 |
| `.github/workflows/deploy.yml` | CI/CD: build 3 Docker images, SSH deploy, prisma migrate | Sprint 6 |

[Ref: DOC1 — 1.2, DOC10 — 10.2, 10.5, 10.7]

---

## SECTION D — apps/web (Next.js 15)

[Ref: DOC1 — 1.2, DOC8 — all sections]
> All web UI files must conform to `DOC13 — Frontend Design & UI/UX Guide` for component specs, design tokens, and layout patterns, and `DOC14 — Page Content & UI Sections Map` for page-level content and section structure.

### D.1 — Root Config Files

| File | Description | Sprint |
|---|---|---|
| `apps/web/package.json` | Dependencies: next, react, next-auth, socket.io-client, zustand, @tanstack/react-query, framer-motion | Sprint 1 |
| `apps/web/tsconfig.json` | TypeScript strict mode, path aliases (@/ → src/) | Sprint 1 |
| `apps/web/next.config.ts` | output: standalone, image domains, env vars | Sprint 1 |
| `apps/web/tailwind.config.ts` | Tailwind config with shadcn/ui theme extension | Sprint 1 | [Ref: DOC13 — 1.5 Tailwind Config] |
| `apps/web/postcss.config.js` | PostCSS with tailwindcss and autoprefixer | Sprint 1 |
| `apps/web/middleware.ts` | Subdomain routing: rewrites *.domain.com → /p/[subdomain] | Sprint 5 |
| `apps/web/Dockerfile` | Production multi-stage build (standalone output) | Sprint 6 |
| `apps/web/Dockerfile.dev` | Dev build with hot reload volume mounts | Sprint 1 |

### D.2 — App Router: Root Layout

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/layout.tsx` | Root layout: SessionProvider, QueryClientProvider, ThemeProvider, SocketProvider | Sprint 1 | [Ref: DOC13 — Section 9 Dark Mode] |
| `apps/web/app/globals.css` | Global CSS, Tailwind directives, CSS variables | Sprint 1 | [Ref: DOC13 — Section 1 Color System, Section 2 Typography] |

### D.1b — Root Config Files (SEO & Static Assets)

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/robots.ts` | Next.js robots.txt generator | Sprint 6 |
| `apps/web/app/sitemap.ts` | Next.js sitemap generator (marketing pages + public projects) | Sprint 6 |
| `apps/web/public/og-image.png` | Default Open Graph image (1200×630px) | Sprint 6 |
| `apps/web/public/favicon.ico` | Platform favicon | Sprint 1 |

### D.3 — App Router: Auth Group `(auth)/`

[Ref: DOC14 — Pages 1–5]

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/(auth)/layout.tsx` | Centered card layout, no sidebar, no nav | Sprint 1 |
| `apps/web/app/(auth)/login/page.tsx` | Email/password login form, Google OAuth button | Sprint 1 |
| `apps/web/app/(auth)/register/page.tsx` | Registration form with referral code field | Sprint 1 |
| `apps/web/app/(auth)/forgot-password/page.tsx` | Email input to trigger password reset | Sprint 2 |
| `apps/web/app/(auth)/reset-password/page.tsx` | New password form, reads token from URL | Sprint 2 |
| `apps/web/app/(auth)/verify-email/page.tsx` | Email verification confirmation page | Sprint 2 |

### D.4 — App Router: Marketing Group `(marketing)/`

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/(marketing)/layout.tsx` | Public nav + footer layout | Sprint 6 |
| `apps/web/app/(marketing)/page.tsx` | Main landing page — renders sections from DB | Sprint 6 |
| `apps/web/app/(marketing)/pricing/page.tsx` | Pricing page — fetches plans from API | Sprint 6 |
| `apps/web/app/(marketing)/privacy/page.tsx` | Privacy policy static page | Sprint 6 |
| `apps/web/app/(marketing)/terms/page.tsx` | Terms of service static page | Sprint 6 |

### D.5 — App Router: Dashboard Group `dashboard/`

[Ref: DOC14 — Pages 6–17]

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/dashboard/layout.tsx` | Sidebar + topbar layout, requires auth session; renders ImpersonationBanner when session is an impersonation | Sprint 1 | [Ref: DOC13 — Section 5.1 Dashboard Shell] |
| `apps/web/app/dashboard/page.tsx` | Project list grid with search, filter, create button | Sprint 4 |
| `apps/web/app/dashboard/create/page.tsx` | New project wizard: name, template, initial prompt | Sprint 4 |
| `apps/web/app/dashboard/projects/[id]/page.tsx` | Project detail — redirects to chat page | Sprint 4 |
| `apps/web/app/dashboard/projects/[id]/settings/page.tsx` | Project settings: name, description, custom instructions, visibility | Sprint 4 |
| `apps/web/app/dashboard/chat/[projectId]/page.tsx` | THE BUILDER UI — split chat panel + preview frame | Sprint 4 | [Ref: DOC13 — Section 6 Builder UI] |
| `apps/web/app/dashboard/files/[projectId]/page.tsx` | File manager: upload, browse, delete project assets | Sprint 4 |
| `apps/web/app/dashboard/billing/page.tsx` | Current plan, subscription status, transaction history | Sprint 3 |
| `apps/web/app/dashboard/billing/plans/page.tsx` | Plan selection grid with upgrade/downgrade | Sprint 3 |
| `apps/web/app/dashboard/referral/page.tsx` | Referral dashboard: code, stats, credit balance | Sprint 6 |
| `apps/web/app/dashboard/settings/page.tsx` | Profile settings: name, locale, avatar | Sprint 2 |
| `apps/web/app/dashboard/settings/ai/page.tsx` | AI settings: provider, API keys, sound preferences | Sprint 2 |
| `apps/web/app/dashboard/settings/notifications/page.tsx` | Notification preferences and history | Sprint 6 |

### D.6 — App Router: Admin Group `admin/`

[Ref: DOC14 — Pages 18–31]

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/admin/layout.tsx` | Admin sidebar layout, requires role=admin | Sprint 2 | [Ref: DOC13 — Section 5.2 Admin Shell] |
| `apps/web/app/admin/page.tsx` | Overview: stats cards (users, MRR, builds today, credits used) | Sprint 2 |
| `apps/web/app/admin/users/page.tsx` | Users DataTable with suspend/activate/impersonate/credits actions | Sprint 2 |
| `apps/web/app/admin/users/[id]/page.tsx` | User detail: edit profile, adjust credits, view subscriptions | Sprint 2 |
| `apps/web/app/admin/plans/page.tsx` | Plan cards with drag-to-reorder, feature toggle list | Sprint 3 |
| `apps/web/app/admin/ai-providers/page.tsx` | AI provider CRUD with test-connection button | Sprint 4 |
| `apps/web/app/admin/ai-builders/page.tsx` | Builder config CRUD (URL, server key, max iterations) | Sprint 4 |
| `apps/web/app/admin/subscriptions/page.tsx` | Subscriptions DataTable with extend/cancel actions | Sprint 3 |
| `apps/web/app/admin/transactions/page.tsx` | Transactions DataTable with approve/reject for bank transfers | Sprint 3 |
| `apps/web/app/admin/plugins/page.tsx` | Plugin cards with activate/deactivate/configure modal | Sprint 3 |
| `apps/web/app/admin/templates/page.tsx` | Template grid with plan assignment | Sprint 4 |
| `apps/web/app/admin/languages/page.tsx` | Language table with enable/disable toggle | Sprint 6 |
| `apps/web/app/admin/referrals/page.tsx` | Referral stats and referral list | Sprint 6 |
| `apps/web/app/admin/cronjobs/page.tsx` | Cron job list with last run status and log viewer | Sprint 6 |
| `apps/web/app/admin/settings/page.tsx` | Tabbed settings: General, Email, AI, Billing, Auth, Domains, GDPR, Referral, Integrations | Sprint 2 |
| `apps/web/app/admin/landing/page.tsx` | Landing page editor: CRUD for LandingSection, LandingContent, LandingItem records | Sprint 2 |

### D.7 — App Router: Install Wizard `install/`

[Ref: DOC14 — Page 35]

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/install/page.tsx` | Installer wizard: DB connection → admin user → complete | Sprint 2 |

### D.7b — App Router: System Pages

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/maintenance/page.tsx` | Maintenance mode page — shown to non-admin users when maintenance mode is enabled | Sprint 6 |

### D.8 — App Router: Published Sites `p/`

[Ref: DOC14 — Page 36]

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/p/[subdomain]/[...path]/page.tsx` | Serves built project files from R2/storage, injects __APP_CONFIG__ | Sprint 5 |

### D.8b — App Router: Account `account/`

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/account/cancel-deletion/page.tsx` | Cancels a scheduled account deletion via token from email link | Sprint 6 |

### D.9 — App Router: Next.js API Routes `api/`

| File | Description | Sprint |
|---|---|---|
| `apps/web/app/api/auth/[...nextauth]/route.ts` | NextAuth.js v4 handler: credentials + Google OAuth | Sprint 1 |
| `apps/web/app/api/health/route.ts` | Health check endpoint for uptime monitoring | Sprint 1 |
| `apps/web/app/api/preview/[projectId]/route.ts` | Proxies builder workspace preview to iframe in chat page | Sprint 5 |

### D.10 — Components: UI (shadcn/ui)

[Ref: DOC13 — Section 4 Component Library Rules]

| File | Description | Sprint |
|---|---|---|
| `apps/web/components/ui/button.tsx` | shadcn Button component | Sprint 1 |
| `apps/web/components/ui/input.tsx` | shadcn Input component | Sprint 1 |
| `apps/web/components/ui/dialog.tsx` | shadcn Dialog/Modal component | Sprint 1 |
| `apps/web/components/ui/table.tsx` | shadcn Table component | Sprint 2 |
| `apps/web/components/ui/tabs.tsx` | shadcn Tabs component | Sprint 2 |
| `apps/web/components/ui/dropdown-menu.tsx` | shadcn DropdownMenu component | Sprint 2 |
| `apps/web/components/ui/badge.tsx` | shadcn Badge component | Sprint 2 |
| `apps/web/components/ui/card.tsx` | shadcn Card component | Sprint 1 |
| `apps/web/components/ui/select.tsx` | shadcn Select component | Sprint 2 |
| `apps/web/components/ui/textarea.tsx` | shadcn Textarea component | Sprint 2 |
| `apps/web/components/ui/switch.tsx` | shadcn Switch/Toggle component | Sprint 2 |
| `apps/web/components/ui/toast.tsx` | shadcn Toast notification component | Sprint 1 |
| `apps/web/components/ui/avatar.tsx` | shadcn Avatar component | Sprint 2 |
| `apps/web/components/ui/separator.tsx` | shadcn Separator component | Sprint 1 |
| `apps/web/components/ui/skeleton.tsx` | shadcn Skeleton loading component | Sprint 2 |
| `apps/web/components/ui/scroll-area.tsx` | shadcn ScrollArea component | Sprint 4 |
| `apps/web/components/ui/tooltip.tsx` | shadcn Tooltip component | Sprint 4 |
| `apps/web/components/ui/progress.tsx` | shadcn Progress bar component | Sprint 4 |

### D.11 — Components: Builder

[Ref: DOC13 — Section 6 Builder UI Design]

| File | Description | Sprint |
|---|---|---|
| `apps/web/components/builder/ChatPanel.tsx` | Left panel: message list, input bar, credit display, stop button | Sprint 4 |
| `apps/web/components/builder/ChatMessage.tsx` | Dispatcher: renders correct component per event type | Sprint 4 |
| `apps/web/components/builder/ThinkingMessage.tsx` | Collapsible AI reasoning display with iteration counter | Sprint 4 |
| `apps/web/components/builder/ToolCallMessage.tsx` | Tool call/result display with collapsible params/output | Sprint 4 |
| `apps/web/components/builder/ActionMessage.tsx` | File create/modify action display with category icon | Sprint 4 |
| `apps/web/components/builder/AssistantMessage.tsx` | Final AI text response with markdown rendering | Sprint 4 |
| `apps/web/components/builder/UserMessage.tsx` | User prompt bubble | Sprint 4 |
| `apps/web/components/builder/ErrorMessage.tsx` | Build error display | Sprint 4 |
| `apps/web/components/builder/ActivityMessage.tsx` | Summarization/compaction status message | Sprint 4 |
| `apps/web/components/builder/PreviewFrame.tsx` | Right panel: iframe with viewport toggles (desktop/tablet/mobile) | Sprint 5 |
| `apps/web/components/builder/PreviewInspector.tsx` | Click-to-inspect overlay via postMessage to iframe | Sprint 5 |
| `apps/web/components/builder/ProjectSettingsPanel.tsx` | Slide-out panel: theme, custom instructions, visibility | Sprint 4 |
| `apps/web/components/builder/ThumbnailCapture.tsx` | Captures iframe screenshot for project thumbnail | Sprint 5 |
| `apps/web/components/builder/FileAttachment.tsx` | File upload button in chat input, shows attached file chips | Sprint 4 |
| `apps/web/components/builder/SoundPlayer.tsx` | Plays notification sounds on build events | Sprint 4 |
| `apps/web/components/builder/CreditDisplay.tsx` | Shows remaining build credits with progress bar | Sprint 4 |
| `apps/web/components/builder/BuildStatusBadge.tsx` | Badge showing current build status (idle/queued/running/completed/failed/cancelled) | Sprint 4 |

### D.12 — Components: Admin

| File | Description | Sprint |
|---|---|---|
| `apps/web/components/admin/DataTable.tsx` | Generic TanStack Table with server-side pagination, search, row actions | Sprint 2 |
| `apps/web/components/admin/StatsCard.tsx` | Metric card with icon, value, trend indicator | Sprint 2 |
| `apps/web/components/admin/SettingsTabs.tsx` | Tabbed settings form with group-based save | Sprint 2 |
| `apps/web/components/admin/UserActionsMenu.tsx` | Dropdown: edit, suspend, impersonate, adjust credits | Sprint 2 |
| `apps/web/components/admin/PluginConfigModal.tsx` | Modal for plugin configuration form (dynamic fields from getConfigSchema) | Sprint 3 |
| `apps/web/components/admin/PlanForm.tsx` | Plan create/edit form with all limit fields | Sprint 3 |
| `apps/web/components/admin/CronLogViewer.tsx` | Log viewer for cron job execution history | Sprint 6 |

### D.13 — Components: Billing

| File | Description | Sprint |
|---|---|---|
| `apps/web/components/billing/PlanCard.tsx` | Plan display card with features list and subscribe button | Sprint 3 |
| `apps/web/components/billing/PaymentMethodSelector.tsx` | Gateway selector: Stripe / PayPal / Bank Transfer / Referral Credits | Sprint 3 |
| `apps/web/components/billing/BankTransferInstructions.tsx` | Bank details display after bank transfer initiation | Sprint 3 |
| `apps/web/components/billing/InvoiceDownload.tsx` | Invoice PDF download button | Sprint 3 |

### D.14 — Components: Projects

| File | Description | Sprint |
|---|---|---|
| `apps/web/components/projects/ProjectCard.tsx` | Project grid card with thumbnail, status badge, actions menu | Sprint 4 |
| `apps/web/components/projects/ProjectGrid.tsx` | Responsive grid layout for project cards | Sprint 4 |
| `apps/web/components/projects/TemplateSelector.tsx` | Template picker grid for new project wizard | Sprint 4 |

### D.15 — Components: Landing

[Ref: DOC14 — Page 32 Landing Page]

| File | Description | Sprint |
|---|---|---|
| `apps/web/components/landing/HeroSection.tsx` | Hero section with headline, subheadline, CTA buttons | Sprint 6 |
| `apps/web/components/landing/FeaturesSection.tsx` | Features grid section | Sprint 6 |
| `apps/web/components/landing/PricingSection.tsx` | Pricing cards section (reads from API) | Sprint 6 |
| `apps/web/components/landing/TestimonialsSection.tsx` | Testimonials carousel section | Sprint 6 |
| `apps/web/components/landing/FaqSection.tsx` | FAQ accordion section | Sprint 6 |
| `apps/web/components/landing/StatsSection.tsx` | Stats/numbers section | Sprint 6 |
| `apps/web/components/landing/CtaSection.tsx` | Call-to-action section | Sprint 6 |

### D.16 — Components: Shared

| File | Description | Sprint |
|---|---|---|
| `apps/web/components/shared/Navbar.tsx` | Marketing nav with logo, links, auth buttons | Sprint 6 |
| `apps/web/components/shared/Sidebar.tsx` | Dashboard sidebar with nav links, user info, plan badge | Sprint 1 |
| `apps/web/components/shared/AdminSidebar.tsx` | Admin sidebar with all admin nav links | Sprint 2 |
| `apps/web/components/shared/Topbar.tsx` | Dashboard topbar with notification bell, user menu | Sprint 1 |
| `apps/web/components/shared/NotificationBell.tsx` | Bell icon with unread count badge, dropdown list | Sprint 6 |
| `apps/web/components/shared/LanguageSwitcher.tsx` | Language selector dropdown | Sprint 6 |
| `apps/web/components/shared/CookieConsent.tsx` | GDPR cookie consent banner | Sprint 6 |
| `apps/web/components/shared/Footer.tsx` | Marketing footer with links | Sprint 6 |

### D.17 — Hooks

| File | Description | Sprint |
|---|---|---|
| `apps/web/hooks/useBuilderSocket.ts` | Socket.io hook: joins session room, handles all builder events | Sprint 4 |
| `apps/web/hooks/useBuilderChat.ts` | Main chat hook: sends messages, manages session state | Sprint 4 |
| `apps/web/hooks/useBuildCredits.ts` | Fetches and tracks build credit balance | Sprint 4 |
| `apps/web/hooks/useChatHistory.ts` | Loads and manages conversation history | Sprint 4 |
| `apps/web/hooks/useChatFileUpload.ts` | Handles file attachment upload to R2 before sending | Sprint 4 |
| `apps/web/hooks/useChatSounds.ts` | Plays sounds on build events based on user sound settings | Sprint 4 |
| `apps/web/hooks/usePreviewInspector.ts` | Manages click-to-inspect state via postMessage | Sprint 5 |
| `apps/web/hooks/usePreviewThemeSync.ts` | Injects CSS variables into preview iframe on theme change | Sprint 5 |
| `apps/web/hooks/useThumbnailCapture.ts` | Captures iframe screenshot via html2canvas | Sprint 5 |
| `apps/web/hooks/useUserChannel.ts` | Listens to user:notification and user:credits_updated events | Sprint 6 |
| `apps/web/hooks/useSessionReconnection.ts` | Re-joins session room and fetches missed state on reconnect | Sprint 4 |

### D.18 — Lib

| File | Description | Sprint |
|---|---|---|
| `apps/web/lib/api-client.ts` | Typed fetch wrapper for Express API with JWT injection | Sprint 1 |
| `apps/web/lib/socket-client.ts` | Socket.io client singleton with auth token | Sprint 4 |
| `apps/web/lib/auth.ts` | NextAuth.js v5 config: credentials provider + Google OAuth | Sprint 1 |
| `apps/web/lib/currency.ts` | Currency formatting utilities | Sprint 3 |
| `apps/web/lib/utils.ts` | cn() class merger, date formatters, slug generator | Sprint 1 |
| `apps/web/lib/theme-presets.ts` | Maps theme preset slugs to CSS variable overrides | Sprint 4 |

### D.19 — Stores (Zustand)

| File | Description | Sprint |
|---|---|---|
| `apps/web/stores/builder.store.ts` | Builder state: status, events array, sessionId, creditsUsed | Sprint 4 |

### D.20 — Types

| File | Description | Sprint |
|---|---|---|
| `apps/web/types/builder.ts` | BuilderEvent union type, BuildStatus, SessionState | Sprint 4 |
| `apps/web/types/chat.ts` | Message type, ConversationHistory | Sprint 4 |
| `apps/web/types/billing.ts` | PlanDto, SubscriptionDto, TransactionDto | Sprint 3 |
| `apps/web/types/admin.ts` | AdminUserDto, AdminStatsDto | Sprint 2 |
| `apps/web/types/notifications.ts` | UserNotificationDto | Sprint 6 |
| `apps/web/types/index.ts` | Re-exports all types | Sprint 1 |

---

## SECTION E — apps/api (Express)

[Ref: DOC1 — 1.2, DOC3 — all sections, DOC4 — all sections, DOC6 — all sections, DOC7 — all sections]

### E.1 — Root Config Files

| File | Description | Sprint |
|---|---|---|
| `apps/api/package.json` | Dependencies: express, prisma, bullmq, socket.io, stripe, bcrypt, jsonwebtoken, pino | Sprint 1 |
| `apps/api/tsconfig.json` | TypeScript strict mode, outDir: dist | Sprint 1 |
| `apps/api/Dockerfile` | Production multi-stage build | Sprint 6 |
| `apps/api/Dockerfile.dev` | Dev build with ts-node-dev hot reload | Sprint 1 |

### E.2 — Prisma

| File | Description | Sprint |
|---|---|---|
| `apps/api/prisma/schema.prisma` | Complete Prisma schema — all 25 models from DOC2 | Sprint 1 |
| `apps/api/prisma/seed.ts` | Seed: admin user, AI providers, builder, plans, templates, languages, plugins | Sprint 1 |
| `apps/api/prisma/migrations/` | Directory — all migration files generated by prisma migrate dev | Sprint 1 |

### E.3 — Entry Point

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/index.ts` | Express server entry: creates HTTP server, attaches Socket.io, starts BullMQ workers, calls setupScheduler | Sprint 1 |

### E.4 — Routes

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/routes/auth.routes.ts` | Auth endpoints: register, login, logout, refresh, me, verify-email, forgot/reset password | Sprint 1 |
| `apps/api/src/routes/profile.routes.ts` | Profile endpoints: GET/PUT profile, password, avatar, ai-settings, notifications, export-data, deletion | Sprint 2 |
| `apps/api/src/routes/project.routes.ts` | Project CRUD: list, create, get, update, delete, restore, thumbnail | Sprint 4 |
| `apps/api/src/routes/builder.routes.ts` | Builder endpoints: chat/message, build/stop, build/status, workspace files, suggestions | Sprint 4 |
| `apps/api/src/routes/billing.routes.ts` | Billing: plans, subscribe, portal, transactions, invoice, paypal capture | Sprint 3 |
| `apps/api/src/routes/files.routes.ts` | File manager: list, upload, upload-url, delete | Sprint 4 |
| `apps/api/src/routes/templates.routes.ts` | Templates: list, get | Sprint 4 |
| `apps/api/src/routes/domains.routes.ts` | Custom domains: get, add, delete, verify | Sprint 5 |
| `apps/api/src/routes/referral.routes.ts` | Referral: code, generate, stats, track | Sprint 6 |
| `apps/api/src/routes/notifications.routes.ts` | Notifications: list, read, delete | Sprint 6 |
| `apps/api/src/routes/publish.routes.ts` | Publishing: publish, unpublish, status, subdomain | Sprint 5 |
| `apps/api/src/routes/landing.routes.ts` | Landing page: public GET | Sprint 6 |
| `apps/api/src/routes/admin.routes.ts` | All admin endpoints (users, plans, providers, builders, subscriptions, transactions, plugins, settings, templates, languages, referrals, cronjobs, landing) | Sprint 2 |
| `apps/api/src/routes/webhooks.routes.ts` | Webhooks: stripe, paypal, builder | Sprint 3 |
| `apps/api/src/routes/install.routes.ts` | Installer: status, database, admin, complete | Sprint 2 |
| `apps/api/src/routes/internal.routes.ts` | Internal (X-Server-Key): templates, firebase-collections, file upload from app | Sprint 4 |
| `apps/api/src/routes/health.routes.ts` | Health check: GET /health (DB + Redis ping) | Sprint 1 |

### E.5 — Controllers

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/controllers/auth.controller.ts` | Handles all auth route logic | Sprint 1 |
| `apps/api/src/controllers/profile.controller.ts` | Handles profile, AI settings, GDPR requests | Sprint 2 |
| `apps/api/src/controllers/project.controller.ts` | Handles project CRUD | Sprint 4 |
| `apps/api/src/controllers/builder.controller.ts` | Handles chat/message, build stop/status, workspace proxy | Sprint 4 |
| `apps/api/src/controllers/billing.controller.ts` | Handles subscription, portal, transactions, invoice | Sprint 3 |
| `apps/api/src/controllers/files.controller.ts` | Handles file upload, list, delete | Sprint 4 |
| `apps/api/src/controllers/publish.controller.ts` | Handles publish, unpublish, subdomain assignment | Sprint 5 |
| `apps/api/src/controllers/domains.controller.ts` | Handles custom domain CRUD and DNS verification | Sprint 5 |
| `apps/api/src/controllers/referral.controller.ts` | Handles referral code, stats, click tracking | Sprint 6 |
| `apps/api/src/controllers/notifications.controller.ts` | Handles notification list, read, delete | Sprint 6 |
| `apps/api/src/controllers/webhooks.controller.ts` | Handles Stripe/PayPal/builder webhooks | Sprint 3 |
| `apps/api/src/controllers/install.controller.ts` | Handles installer wizard steps | Sprint 2 |
| `apps/api/src/controllers/internal.controller.ts` | Handles AI service internal API calls | Sprint 4 |
| `apps/api/src/controllers/admin/users.controller.ts` | Admin user CRUD, suspend, impersonate, credit adjust; self-action guards on updateUser/suspendUser/deleteUser (403 if userId === req.user.id); listUsers excludes req.user.id; getUser selects emailVerifiedAt and _count.projects | Sprint 2 |
| `apps/api/src/controllers/admin/plans.controller.ts` | Admin plan CRUD, reorder | Sprint 3 |
| `apps/api/src/controllers/admin/aiProviders.controller.ts` | Admin AI provider CRUD, test connection | Sprint 4 |
| `apps/api/src/controllers/admin/builders.controller.ts` | Admin builder CRUD | Sprint 4 |
| `apps/api/src/controllers/admin/subscriptions.controller.ts` | Admin subscription management | Sprint 3 |
| `apps/api/src/controllers/admin/transactions.controller.ts` | Admin transaction approve/reject | Sprint 3 |
| `apps/api/src/controllers/admin/plugins.controller.ts` | Admin plugin activate/deactivate/configure | Sprint 3 |
| `apps/api/src/controllers/admin/templates.controller.ts` | Admin template CRUD | Sprint 4 |
| `apps/api/src/controllers/admin/settings.controller.ts` | Admin system settings GET/PUT per group | Sprint 2 |
| `apps/api/src/controllers/admin/languages.controller.ts` | Admin language enable/disable | Sprint 6 |
| `apps/api/src/controllers/admin/referrals.controller.ts` | Admin referral list and stats | Sprint 6 |
| `apps/api/src/controllers/admin/cronjobs.controller.ts` | Admin cron job list and log viewer | Sprint 6 |
| `apps/api/src/controllers/admin/landing.controller.ts` | Admin landing section/content/item CRUD | Sprint 6 |
| `apps/api/src/controllers/admin/stats.controller.ts` | Admin overview stats (`getOverview`) + system health (`getSystemHealth`: DB ping, Redis ping, nodeVersion, buildId) | Sprint 2 |

### E.6 — Services

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/services/builder.service.ts` | Orchestrates AI builds: validates, selects builder, POSTs to AI service, updates project | Sprint 4 |
| `apps/api/src/services/buildCredit.service.ts` | Credit deduction, balance check, own-key detection | Sprint 4 |
| `apps/api/src/services/project.service.ts` | Project CRUD, soft delete, restore, plan limit enforcement | Sprint 4 |
| `apps/api/src/services/subscription.service.ts` | Subscription lifecycle: activate, expire, cancel, downgrade | Sprint 3 |
| `apps/api/src/services/notification.service.ts` | Creates UserNotification records and emits Socket.io events | Sprint 6 |
| `apps/api/src/services/referral.service.ts` | Referral tracking, commission calculation, credit transactions | Sprint 6 |
| `apps/api/src/services/file.service.ts` | R2 upload/delete, storage quota enforcement | Sprint 4 |
| `apps/api/src/services/domain.service.ts` | DNS verification, SSL provisioning via certbot/acme-client | Sprint 5 |
| `apps/api/src/services/landing.service.ts` | Landing section/content/item CRUD with locale support | Sprint 6 |
| `apps/api/src/services/template.service.ts` | Template CRUD, plan-template assignment, ZIP download | Sprint 4 |
| `apps/api/src/services/audit.service.ts` | Creates AuditLog records for critical actions | Sprint 6 |
| `apps/api/src/services/email.service.ts` | Sends emails via Resend or SMTP fallback using React Email templates | Sprint 2 |
| `apps/api/src/services/internalAi.service.ts` | Generates AI-powered UI copy (suggestions, greetings, headlines) | Sprint 6 |
| `apps/api/src/services/publish.service.ts` | Downloads ZIP from AI service, extracts, injects __APP_CONFIG__, stores in R2 | Sprint 5 |
| `apps/api/src/services/dataExport.service.ts` | Collects all user data, packages as ZIP, uploads to R2 | Sprint 6 |

### E.7 — Middleware

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/middleware/auth.middleware.ts` | Validates JWT Bearer token, attaches user to req | Sprint 1 |
| `apps/api/src/middleware/admin.middleware.ts` | Checks req.user.role === 'admin', returns 403 otherwise | Sprint 2 |
| `apps/api/src/middleware/plan.middleware.ts` | Enforces plan limits: maxProjects, enableSubdomains, enableCustomDomains | Sprint 3 |
| `apps/api/src/middleware/credits.middleware.ts` | Checks user has build credits or own API key | Sprint 4 |
| `apps/api/src/middleware/serverKey.middleware.ts` | Validates X-Server-Key header for AI service routes | Sprint 4 |
| `apps/api/src/middleware/rateLimit.middleware.ts` | express-rate-limit: public 60/min, auth 300/min, builds 10/hour | Sprint 6 |

### E.8 — Jobs (BullMQ)

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/jobs/queues.ts` | Queue definitions: builds, scheduled, notifications, maintenance | Sprint 1 |
| `apps/api/src/jobs/scheduler.ts` | setupScheduler(): registers all 12 cron jobs on startup | Sprint 6 |
| `apps/api/src/jobs/withCronLog.ts` | Wrapper that creates/updates CronLog records around job execution | Sprint 6 |
| `apps/api/src/jobs/checkStaleSessions.job.ts` | Finds running builds >30min, calls AI service status, marks failed | Sprint 4 |
| `apps/api/src/jobs/cleanWorkspaces.job.ts` | Removes AI service workspaces for deleted/old projects | Sprint 4 |
| `apps/api/src/jobs/manageSubscriptions.job.ts` | Expires subscriptions past endsAt, downgrades users to free plan | Sprint 3 |
| `apps/api/src/jobs/processAccountDeletion.job.ts` | Deletes users with scheduledDeletionAt <= now | Sprint 6 |
| `apps/api/src/jobs/provisionSsl.job.ts` | Provisions Let's Encrypt certs for verified custom domains | Sprint 5 |
| `apps/api/src/jobs/pruneData.job.ts` | Deletes old audit logs, cron logs, expired data exports | Sprint 6 |
| `apps/api/src/jobs/purgeOldProjects.job.ts` | Permanently deletes soft-deleted projects >30 days old | Sprint 6 |
| `apps/api/src/jobs/resetBuildCredits.job.ts` | Monthly credit reset for all active subscribers | Sprint 3 |
| `apps/api/src/jobs/processDataExport.job.ts` | Packages user data as ZIP, uploads to R2, sends email | Sprint 6 |
| `apps/api/src/jobs/sendRenewalReminders.job.ts` | Sends renewal reminder emails 7 days before renewal | Sprint 6 |
| `apps/api/src/jobs/flushSentryReports.job.ts` | Sends queued SentryPendingReport records to Sentry API | Sprint 6 |
| `apps/api/src/jobs/refreshInternalAiContent.job.ts` | Regenerates AI-powered UI copy for all active locales | Sprint 6 |

### E.9 — Events (Socket.io Emitters)

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/events/builder.events.ts` | emitBuilderStatus/Thinking/Action/ToolCall/ToolResult/Message/Error/Complete/SummarizationComplete | Sprint 4 |
| `apps/api/src/events/notification.events.ts` | emitUserNotification, emitCreditsUpdated, emitProjectStatusUpdated | Sprint 6 |

### E.10 — Plugins

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/plugins/PluginManager.ts` | Loads, caches, and invalidates payment gateway plugins | Sprint 3 |
| `apps/api/src/plugins/contracts/Plugin.interface.ts` | PluginManifest, ConfigField, Plugin interfaces | Sprint 3 |
| `apps/api/src/plugins/contracts/PaymentGateway.interface.ts` | PaymentGatewayPlugin interface with 8 methods | Sprint 3 |
| `apps/api/src/plugins/gateways/stripe/stripe.plugin.ts` | Stripe plugin: initPayment, handleWebhook, callback, cancelSubscription, getSubscriptionStatus, getPortalUrl | Sprint 3 |
| `apps/api/src/plugins/gateways/paypal/paypal.plugin.ts` | PayPal plugin: initPayment, handleWebhook, callback, cancelSubscription | Sprint 3 |
| `apps/api/src/plugins/gateways/bank-transfer/bankTransfer.plugin.ts` | Bank Transfer plugin: initPayment (returns bank details), manual approval flow | Sprint 3 |

### E.11 — Lib

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/lib/prisma.ts` | PrismaClient singleton | Sprint 1 |
| `apps/api/src/lib/redis.ts` | Redis client singleton (ioredis) | Sprint 1 |
| `apps/api/src/lib/storage.ts` | S3/R2 client (AWS SDK v3), upload/download/delete/presign helpers | Sprint 4 |
| `apps/api/src/lib/mailer.ts` | Email sender: Resend primary, Nodemailer SMTP fallback | Sprint 2 |
| `apps/api/src/lib/encryption.ts` | AES-256-GCM encrypt/decrypt for sensitive DB fields | Sprint 2 |
| `apps/api/src/lib/jwt.ts` | signJwt, verifyJwt, signRefreshToken, verifyRefreshToken | Sprint 1 |
| `apps/api/src/lib/logger.ts` | pino logger with structured JSON output | Sprint 1 |

### E.12 — Types

| File | Description | Sprint |
|---|---|---|
| `apps/api/src/types/dto.ts` | UserDto, ProjectDto, PlanDto, SubscriptionDto, Message — all API response shapes | Sprint 1 |
| `apps/api/src/types/express.d.ts` | Express Request augmentation: req.user, req.io | Sprint 1 |

---

## SECTION F — packages/ai-service

[Ref: DOC5 — all sections]

### F.1 — Root Config Files

| File | Description | Sprint |
|---|---|---|
| `packages/ai-service/package.json` | Dependencies: express, @anthropic-ai/sdk, openai, adm-zip, axios | Sprint 4 |
| `packages/ai-service/tsconfig.json` | TypeScript strict mode, outDir: dist | Sprint 4 |
| `packages/ai-service/Dockerfile` | Production multi-stage build | Sprint 6 |
| `packages/ai-service/Dockerfile.dev` | Dev build with ts-node-dev | Sprint 4 |

### F.2 — Source Files

| File | Description | Sprint |
|---|---|---|
| `packages/ai-service/src/index.ts` | Express server entry: X-Server-Key middleware, mounts router, listens on port 4001 | Sprint 4 |
| `packages/ai-service/src/routes.ts` | All 14 HTTP routes: /api/run, /api/chat/:id, /api/status/:id, /api/stop/:id, /api/suggestions/:id, /api/files-workspace/:id, /api/file-workspace/:id, /api/build-workspace/:id, /api/build-output-workspace/:id, /api/theme-workspace/:id, /api/workspaces, /api/cleanup-workspaces, /health | Sprint 4 |
| `packages/ai-service/src/orchestrator.ts` | Main AI agent loop: session management, iteration loop, tool execution, compaction trigger | Sprint 4 |
| `packages/ai-service/src/workspace.ts` | Workspace init from template ZIP, file listing, path safety, PROTECTED_FILES set | Sprint 4 |
| `packages/ai-service/src/build.ts` | runBuild(): execSync npm install/build, getBuildOutputZip() | Sprint 4 |
| `packages/ai-service/src/compaction.ts` | compactHistory(): summarizes old turns, keeps last 4, returns CompactionResult | Sprint 4 |
| `packages/ai-service/src/webhook.ts` | callWebhook(): POSTs events to Express API with X-Server-Key | Sprint 4 |
| `packages/ai-service/src/types.ts` | StartSessionPayload, AiConfig, SessionState, ProviderMessage types | Sprint 4 |
| `packages/ai-service/src/config.ts` | workspacesDir, serverKey, port, apiCallbackTimeout config | Sprint 4 |

### F.3 — Providers

| File | Description | Sprint |
|---|---|---|
| `packages/ai-service/src/providers/base.provider.ts` | BaseProvider interface, ChatChunk, ProviderMessage, ToolDefinition types | Sprint 4 |
| `packages/ai-service/src/providers/anthropic.provider.ts` | Anthropic SDK adapter: streams tool calls and text | Sprint 4 |
| `packages/ai-service/src/providers/openai.provider.ts` | OpenAI SDK adapter (also used for DeepSeek, Grok via baseUrl) | Sprint 4 |
| `packages/ai-service/src/providers/factory.ts` | createProvider(): returns correct provider based on provider_type | Sprint 4 |

### F.4 — Tools

| File | Description | Sprint |
|---|---|---|
| `packages/ai-service/src/tools/registry.ts` | TOOL_DEFINITIONS array: all 11 tool JSON schemas | Sprint 4 |
| `packages/ai-service/src/tools/executor.ts` | executeTool(): dispatches to correct tool implementation | Sprint 4 |
| `packages/ai-service/src/tools/createFile.tool.ts` | Creates new file, rejects if protected or already exists | Sprint 4 |
| `packages/ai-service/src/tools/editFile.tool.ts` | Replaces exact text in file, rejects if not found or ambiguous | Sprint 4 |
| `packages/ai-service/src/tools/readFile.tool.ts` | Reads file content | Sprint 4 |
| `packages/ai-service/src/tools/listFiles.tool.ts` | Lists workspace files, excludes node_modules/dist/hidden | Sprint 4 |
| `packages/ai-service/src/tools/deleteFile.tool.ts` | Deletes file, rejects if protected | Sprint 4 |
| `packages/ai-service/src/tools/renameFile.tool.ts` | Moves/renames file, rejects if protected | Sprint 4 |
| `packages/ai-service/src/tools/batchEditFiles.tool.ts` | Validates all edits first, then applies atomically | Sprint 4 |
| `packages/ai-service/src/tools/analyzeProject.tool.ts` | Returns file tree, component count, TypeScript file count | Sprint 4 |
| `packages/ai-service/src/tools/listComponents.tool.ts` | Lists shadcn/ui and custom components separately | Sprint 4 |
| `packages/ai-service/src/tools/fetchTemplates.tool.ts` | Fetches template list from API using .webswiftai-meta.json | Sprint 4 |
| `packages/ai-service/src/tools/validateTypeScript.tool.ts` | Runs esbuild syntax check, skips if no node_modules | Sprint 4 |

### F.5 — Constants

| File | Description | Sprint |
|---|---|---|
| `packages/ai-service/src/constants/protectedFiles.ts` | PROTECTED_FILES Set: vite.config.ts, tsconfig.json, package.json, index.html, src/main.tsx, src/index.css, postcss.config.js | Sprint 4 |
| `packages/ai-service/src/constants/systemPrompt.ts` | buildSystemPrompt(): generates system prompt with firebase/storage/theme sections | Sprint 4 |

### F.6 — Storage Directories

| File | Description | Sprint |
|---|---|---|
| `packages/ai-service/storage/workspaces/` | Per-session workspace directories: {workspace_id}/ | Sprint 4 |
| `packages/ai-service/storage/logs/` | Per-session build log files | Sprint 4 |

---

## SECTION G — packages/shared-types

[Ref: DOC1 — 1.2]

| File | Description | Sprint |
|---|---|---|
| `packages/shared-types/package.json` | Package definition, exports | Sprint 1 |
| `packages/shared-types/src/builder.types.ts` | BuilderEvent, BuildStatus, SessionState shared types | Sprint 4 |
| `packages/shared-types/src/api.types.ts` | UserDto, ProjectDto, PlanDto, SubscriptionDto shared types | Sprint 1 |
| `packages/shared-types/src/billing.types.ts` | TransactionDto, PaymentMethod, SubscriptionStatus shared types | Sprint 3 |
| `packages/shared-types/src/events.types.ts` | Socket.io event payload types | Sprint 4 |

---

## SECTION H — packages/email-templates

[Ref: DOC1 — 1.2, DOC9 — Sprint 6]

| File | Description | Sprint |
|---|---|---|
| `packages/email-templates/package.json` | Dependencies: @react-email/components, react | Sprint 6 |
| `packages/email-templates/src/welcome.tsx` | Welcome email sent after successful email verification | Sprint 2 |
| `packages/email-templates/src/subscription-activated.tsx` | Subscription activation confirmation email | Sprint 6 |
| `packages/email-templates/src/subscription-cancelled.tsx` | Subscription cancellation confirmation email | Sprint 6 |
| `packages/email-templates/src/subscription-expired.tsx` | Subscription expiry notification email | Sprint 6 |
| `packages/email-templates/src/renewal-reminder.tsx` | 7-day renewal reminder email | Sprint 6 |
| `packages/email-templates/src/payment-completed.tsx` | Payment receipt email | Sprint 6 |
| `packages/email-templates/src/bank-transfer-instructions.tsx` | Bank transfer details email after initiation | Sprint 6 |
| `packages/email-templates/src/bank-transfer-pending.tsx` | Admin notification of pending bank transfer | Sprint 6 |
| `packages/email-templates/src/account-deletion-scheduled.tsx` | Account deletion scheduled with cancellation link | Sprint 6 |
| `packages/email-templates/src/account-deletion-cancelled.tsx` | Account deletion cancellation confirmation | Sprint 6 |
| `packages/email-templates/src/data-export-ready.tsx` | GDPR data export ready with download link | Sprint 6 |
| `packages/email-templates/src/admin-user-registered.tsx` | Admin notification of new user registration | Sprint 6 |
| `packages/email-templates/src/admin-user-deleted.tsx` | Admin notification of user account deletion | Sprint 6 |
| `packages/email-templates/src/admin-payment-notification.tsx` | Admin notification of new payment | Sprint 6 |

---

## SECTION I — Infrastructure Files

[Ref: DOC10 — all sections]

| File | Description | Sprint |
|---|---|---|
| `nginx/webswiftai.conf` | Nginx config: HTTPS, subdomain wildcard, Socket.io upgrade, rate limiting | Sprint 6 |
| `.github/workflows/deploy.yml` | CI/CD: build 3 Docker images, push to GHCR, SSH deploy, prisma migrate | Sprint 6 |

---

## File Count Summary

| Section | File Count |
|---|---|
| Monorepo root | 8 |
| apps/web | 118 |
| apps/api | 82 |
| packages/ai-service | 28 |
| packages/shared-types | 5 |
| packages/email-templates | 15 |
| Infrastructure | 2 |
| **Total** | **258** |
