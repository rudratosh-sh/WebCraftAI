# DOCUMENT 1 — SYSTEM ARCHITECTURE & FOLDER STRUCTURE

## 1.1 Final Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    BROWSER / CLIENT                                  │
│  Next.js 15 (React 19) + socket.io-client + TanStack Query          │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ HTTPS
┌──────────────────────────▼──────────────────────────────────────────┐
│              NEXT.JS APP  (Port 3000)                                │
│  • App Router — all pages (dashboard, admin, auth, landing)         │
│  • Server Components for data fetching                              │
│  • NextAuth.js v5 — session management                              │
│  • Thin API routes (/api/*) for auth callbacks only                 │
│  • Middleware: subdomain routing for published sites                │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ HTTP/REST + WebSocket upgrade
┌──────────────────────────▼──────────────────────────────────────────┐
│              EXPRESS API  (Port 4000)                                │
│  • All business logic — projects, billing, users, admin             │
│  • JWT auth middleware                                               │
│  • Prisma → PostgreSQL                                               │
│  • BullMQ job dispatch → Redis                                       │
│  • Socket.io server (same process, /socket.io path)                 │
│  • Plugin system (Stripe, PayPal, BankTransfer)                     │
└──────────┬───────────────────────────────────────────────────────────┘
           │ HTTP (internal) + BullMQ jobs
┌──────────▼──────────────────────────────────────────────────────────┐
│         AI ORCHESTRATION SERVICE  (Port 4001)                        │
│  • Express HTTP — same API surface as Go binary                     │
│  • Multi-provider AI adapters (OpenAI, Anthropic, DeepSeek, Grok)  │
│  • Tool implementations (create_file, edit_file, etc.)              │
│  • Workspace management: ./storage/workspaces/{sessionId}/          │
│  • npm install + npm run build pipeline                             │
│  • Emits Socket.io events back to Express API                       │
│  • HTTP webhook callback to Express API on complete                 │
└──────────┬──────────────────────────────────────────────────────────┘
           │
┌──────────▼──────────────────────────────────────────────────────────┐
│  PostgreSQL 16          Redis 7          Cloudflare R2 / S3         │
│  (all data)             (sessions,       (file storage,             │
│                          queue,           build outputs,            │
│                          cache)           avatars, assets)          │
└─────────────────────────────────────────────────────────────────────┘
```

**Port summary:**
- 3000 — Next.js (user-facing)
- 4000 — Express API + Socket.io
- 4001 — AI Orchestration Service
- 5432 — PostgreSQL
- 6379 — Redis

**Communication flows:**
- Browser ↔ Next.js: HTTPS page loads, server actions
- Browser ↔ Express API: REST calls via api-client.ts
- Browser ↔ Socket.io: WebSocket on port 4000 (/socket.io)
- Next.js ↔ Express API: Server-side fetch for SSR data
- Express API ↔ AI Service: HTTP POST to start/stop builds + BullMQ jobs
- AI Service → Express API: HTTP webhook on build complete
- AI Service → Socket.io: Emits events via socket.io-client (internal)

## 1.2 Monorepo Structure

```
webswiftai/
├── apps/
│   ├── web/                          # Next.js 15 App Router
│   │   ├── app/
│   │   │   ├── (auth)/               # Auth pages (no sidebar)
│   │   │   │   ├── layout.tsx        # Centered card layout
│   │   │   │   ├── login/page.tsx
│   │   │   │   ├── register/page.tsx
│   │   │   │   ├── forgot-password/page.tsx
│   │   │   │   ├── reset-password/page.tsx
│   │   │   │   └── verify-email/page.tsx
│   │   │   ├── (marketing)/          # Public landing pages
│   │   │   │   ├── layout.tsx        # Marketing nav + footer
│   │   │   │   ├── page.tsx          # Main landing (editable sections)
│   │   │   │   ├── pricing/page.tsx
│   │   │   │   └── privacy/page.tsx
│   │   │   ├── dashboard/            # Authenticated user area
│   │   │   │   ├── layout.tsx        # Sidebar + topbar
│   │   │   │   ├── page.tsx          # Project list
│   │   │   │   ├── create/page.tsx   # New project wizard
│   │   │   │   ├── projects/
│   │   │   │   │   └── [id]/
│   │   │   │   │       ├── page.tsx          # Redirect to chat
│   │   │   │   │       └── settings/page.tsx # Project settings
│   │   │   │   ├── chat/
│   │   │   │   │   └── [projectId]/page.tsx  # THE BUILDER UI
│   │   │   │   ├── files/
│   │   │   │   │   └── [projectId]/page.tsx  # File manager
│   │   │   │   ├── database/
│   │   │   │   │   └── [projectId]/page.tsx  # [Phase 2] Firebase DB viewer — not in Phase 1
│   │   │   │   ├── billing/
│   │   │   │   │   ├── page.tsx      # Current plan + history
│   │   │   │   │   └── plans/page.tsx
│   │   │   │   ├── referral/page.tsx
│   │   │   │   └── settings/
│   │   │   │       ├── page.tsx      # Profile settings
│   │   │   │       ├── ai/page.tsx   # AI API keys
│   │   │   │       └── notifications/page.tsx
│   │   │   ├── admin/                # Admin panel
│   │   │   │   ├── layout.tsx        # Admin sidebar
│   │   │   │   ├── page.tsx          # Overview dashboard
│   │   │   │   ├── users/
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   └── [id]/page.tsx
│   │   │   │   ├── plans/page.tsx
│   │   │   │   ├── ai-builders/page.tsx    # Builder configs
│   │   │   │   ├── ai-providers/page.tsx   # AI provider configs
│   │   │   │   ├── subscriptions/page.tsx
│   │   │   │   ├── transactions/page.tsx
│   │   │   │   ├── plugins/page.tsx
│   │   │   │   ├── templates/page.tsx
│   │   │   │   ├── languages/page.tsx
│   │   │   │   ├── referrals/page.tsx
│   │   │   │   ├── cronjobs/page.tsx
│   │   │   │   └── settings/
│   │   │   │       └── page.tsx      # Tabbed settings
│   │   │   ├── install/              # First-run installer wizard
│   │   │   │   └── page.tsx
│   │   │   ├── p/                    # Published project hosting
│   │   │   │   └── [subdomain]/
│   │   │   │       └── [...path]/page.tsx
│   │   │   └── api/                  # Next.js API routes (thin)
│   │   │       ├── auth/[...nextauth]/route.ts
│   │   │       └── health/route.ts
│   │   ├── components/
│   │   │   ├── ui/                   # shadcn/ui components
│   │   │   ├── admin/                # Admin-specific components
│   │   │   │   ├── DataTable.tsx
│   │   │   │   ├── StatsCard.tsx
│   │   │   │   └── SettingsTabs.tsx
│   │   │   ├── builder/              # Chat + preview components
│   │   │   │   ├── ChatPanel.tsx
│   │   │   │   ├── ChatMessage.tsx
│   │   │   │   ├── ThinkingMessage.tsx
│   │   │   │   ├── ToolCallMessage.tsx
│   │   │   │   ├── ToolResultMessage.tsx
│   │   │   │   ├── ActionMessage.tsx
│   │   │   │   ├── ActivityMessage.tsx
│   │   │   │   ├── PreviewFrame.tsx
│   │   │   │   ├── PreviewInspector.tsx
│   │   │   │   ├── ProjectSettingsPanel.tsx
│   │   │   │   ├── ThumbnailCapture.tsx
│   │   │   │   ├── FileAttachment.tsx
│   │   │   │   └── SoundPlayer.tsx
│   │   │   ├── billing/
│   │   │   │   ├── PlanCard.tsx
│   │   │   │   ├── PaymentMethodSelector.tsx
│   │   │   │   └── BankTransferInstructions.tsx
│   │   │   ├── projects/
│   │   │   │   ├── ProjectCard.tsx
│   │   │   │   └── ProjectGrid.tsx
│   │   │   ├── landing/              # Editable landing sections
│   │   │   │   ├── HeroSection.tsx
│   │   │   │   ├── FeaturesSection.tsx
│   │   │   │   ├── PricingSection.tsx
│   │   │   │   ├── TestimonialsSection.tsx
│   │   │   │   └── FaqSection.tsx
│   │   │   └── shared/
│   │   │       ├── Navbar.tsx
│   │   │       ├── Sidebar.tsx
│   │   │       ├── NotificationBell.tsx
│   │   │       └── LanguageSwitcher.tsx
│   │   ├── hooks/
│   │   │   ├── useBuilderSocket.ts   # Socket.io hook (replaces useBuilderPusher)
│   │   │   ├── useBuilderChat.ts     # Main chat interaction hook
│   │   │   ├── useBuildCredits.ts
│   │   │   ├── useChatHistory.ts
│   │   │   ├── useChatFileUpload.ts
│   │   │   ├── useChatSounds.ts
│   │   │   ├── usePreviewInspector.ts
│   │   │   ├── usePreviewThemeSync.ts
│   │   │   ├── useThumbnailCapture.ts
│   │   │   ├── useUserChannel.ts
│   │   │   └── useSessionReconnection.ts
│   │   ├── lib/
│   │   │   ├── api-client.ts         # Typed fetch wrapper for Express API
│   │   │   ├── socket-client.ts      # Socket.io client singleton
│   │   │   ├── auth.ts               # NextAuth config
│   │   │   ├── currency.ts
│   │   │   └── utils.ts
│   │   ├── types/                    # TypeScript types (shared with api)
│   │   │   ├── builder.ts
│   │   │   ├── chat.ts
│   │   │   ├── billing.ts
│   │   │   ├── admin.ts
│   │   │   ├── notifications.ts
│   │   │   └── index.ts
│   │   ├── middleware.ts             # Subdomain routing for published sites
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   │
│   └── api/                          # Express API server
│       ├── src/
│       │   ├── index.ts              # Server entry, Socket.io init
│       │   ├── routes/
│       │   │   ├── auth.routes.ts
│       │   │   ├── project.routes.ts
│       │   │   ├── builder.routes.ts # /builder/projects/:id/*
│       │   │   ├── chat.routes.ts
│       │   │   ├── billing.routes.ts
│       │   │   ├── files.routes.ts
│       │   │   ├── templates.routes.ts
│       │   │   ├── domains.routes.ts
│       │   │   ├── referral.routes.ts
│       │   │   ├── notifications.routes.ts
│       │   │   ├── admin.routes.ts
│       │   │   ├── webhooks.routes.ts
│       │   │   └── install.routes.ts
│       │   ├── controllers/
│       │   │   ├── auth.controller.ts
│       │   │   ├── project.controller.ts
│       │   │   ├── builder.controller.ts
│       │   │   ├── billing.controller.ts
│       │   │   ├── admin/
│       │   │   │   ├── users.controller.ts
│       │   │   │   ├── plans.controller.ts
│       │   │   │   ├── aiProviders.controller.ts
│       │   │   │   ├── builders.controller.ts
│       │   │   │   ├── subscriptions.controller.ts
│       │   │   │   ├── transactions.controller.ts
│       │   │   │   ├── plugins.controller.ts
│       │   │   │   ├── templates.controller.ts
│       │   │   │   ├── settings.controller.ts
│       │   │   │   ├── languages.controller.ts
│       │   │   │   ├── referrals.controller.ts
│       │   │   │   ├── cronjobs.controller.ts
│       │   │   │   └── landing.controller.ts
│       │   │   └── webhooks.controller.ts
│       │   ├── services/
│       │   │   ├── builder.service.ts       # Orchestrates AI builds
│       │   │   ├── buildCredit.service.ts
│       │   │   ├── domain.service.ts
│       │   │   ├── project.service.ts
│       │   │   ├── subscription.service.ts
│       │   │   ├── notification.service.ts
│       │   │   ├── referral.service.ts
│       │   │   ├── file.service.ts
│       │   │   ├── landing.service.ts
│       │   │   ├── template.service.ts
│       │   │   ├── audit.service.ts
│       │   │   ├── email.service.ts
│       │   │   ├── firebase.service.ts
│       │   │   └── internalAi.service.ts
│       │   ├── middleware/
│       │   │   ├── auth.middleware.ts       # JWT validation
│       │   │   ├── admin.middleware.ts      # role=admin check
│       │   │   ├── plan.middleware.ts       # Enforce plan limits
│       │   │   ├── credits.middleware.ts    # Check build credits
│       │   │   ├── serverKey.middleware.ts  # X-Server-Key validation
│       │   │   └── rateLimit.middleware.ts
│       │   ├── jobs/                        # BullMQ job handlers
│       │   │   ├── queues.ts                # Queue definitions
│       │   │   ├── scheduler.ts             # Cron schedule setup
│       │   │   ├── checkStaleSessions.job.ts
│       │   │   ├── cleanWorkspaces.job.ts
│       │   │   ├── manageSubscriptions.job.ts
│       │   │   ├── processAccountDeletion.job.ts
│       │   │   ├── provisionSsl.job.ts
│       │   │   ├── pruneData.job.ts
│       │   │   ├── resetBuildCredits.job.ts
│       │   │   ├── processDataExport.job.ts
│       │   │   ├── sendRenewalReminders.job.ts
│       │   │   └── flushSentryReports.job.ts
│       │   ├── events/                      # Socket.io event emitters
│       │   │   ├── builder.events.ts
│       │   │   ├── notification.events.ts
│       │   │   └── credits.events.ts
│       │   ├── plugins/                     # Plugin system
│       │   │   ├── PluginManager.ts
│       │   │   ├── contracts/
│       │   │   │   ├── Plugin.interface.ts
│       │   │   │   └── PaymentGateway.interface.ts
│       │   │   └── gateways/
│       │   │       ├── stripe/
│       │   │       │   ├── stripe.plugin.ts
│       │   │       │   └── stripe.webhook.ts
│       │   │       ├── paypal/
│       │   │       │   ├── paypal.plugin.ts
│       │   │       │   └── paypal.webhook.ts
│       │   │       └── bank-transfer/
│       │   │           └── bankTransfer.plugin.ts
│       │   └── lib/
│       │       ├── prisma.ts
│       │       ├── redis.ts
│       │       ├── queue.ts
│       │       ├── storage.ts           # S3/R2 client
│       │       ├── mailer.ts
│       │       ├── encryption.ts        # AES-256-GCM for sensitive fields
│       │       └── jwt.ts
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── seed.ts
│       │   └── migrations/
│       ├── tsconfig.json
│       └── package.json
│
├── packages/
│   ├── ai-service/                   # AI Orchestration (replaces Go binary)
│   │   ├── src/
│   │   │   ├── index.ts              # Express server entry
│   │   │   ├── routes.ts             # All HTTP routes
│   │   │   ├── orchestrator.ts       # Main AI agent loop
│   │   │   ├── workspace.ts          # Workspace file management
│   │   │   ├── build.ts              # npm install + npm run build
│   │   │   ├── compaction.ts         # Conversation history compaction
│   │   │   ├── events.ts             # Socket.io event emission
│   │   │   ├── webhook.ts            # HTTP callback to Express API
│   │   │   ├── providers/
│   │   │   │   ├── base.provider.ts
│   │   │   │   ├── openai.provider.ts
│   │   │   │   ├── anthropic.provider.ts
│   │   │   │   ├── deepseek.provider.ts
│   │   │   │   ├── grok.provider.ts
│   │   │   │   └── zhipu.provider.ts  # Anthropic-compatible adapter
│   │   │   ├── tools/
│   │   │   │   ├── registry.ts        # Tool definitions + dispatch
│   │   │   │   ├── createFile.tool.ts
│   │   │   │   ├── editFile.tool.ts
│   │   │   │   ├── readFile.tool.ts
│   │   │   │   ├── listFiles.tool.ts
│   │   │   │   ├── deleteFile.tool.ts
│   │   │   │   ├── renameFile.tool.ts
│   │   │   │   ├── batchEditFiles.tool.ts
│   │   │   │   ├── analyzeProject.tool.ts
│   │   │   │   ├── listComponents.tool.ts
│   │   │   │   ├── fetchTemplates.tool.ts
│   │   │   │   └── validateTypeScript.tool.ts
│   │   │   └── constants/
│   │   │       ├── protectedFiles.ts
│   │   │       └── systemPrompt.ts
│   │   ├── storage/
│   │   │   ├── workspaces/           # Per-session workspace dirs
│   │   │   └── logs/                 # Per-session build logs
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── shared-types/                 # Shared TypeScript types
│   │   ├── src/
│   │   │   ├── builder.types.ts
│   │   │   ├── api.types.ts
│   │   │   ├── billing.types.ts
│   │   │   └── events.types.ts
│   │   └── package.json
│   │
│   └── email-templates/              # React Email templates
│       ├── src/
│       │   ├── subscription-activated.tsx
│       │   ├── subscription-cancelled.tsx
│       │   ├── subscription-expired.tsx
│       │   ├── renewal-reminder.tsx
│       │   ├── payment-completed.tsx
│       │   ├── bank-transfer-instructions.tsx
│       │   ├── bank-transfer-pending.tsx
│       │   ├── account-deletion-scheduled.tsx
│       │   ├── account-deletion-cancelled.tsx
│       │   ├── data-export-ready.tsx
│       │   ├── admin-user-registered.tsx
│       │   ├── admin-user-deleted.tsx
│       │   └── admin-payment-notification.tsx
│       └── package.json
│
├── docker-compose.yml
├── docker-compose.prod.yml
├── turbo.json
├── package.json                      # Root workspace
└── .env.example
```

## 1.3 Environment Variables

Every variable the system needs, grouped by service. Copy this to `.env.example` at the monorepo root.

```bash
# ═══════════════════════════════════════════════════════════════
# DATABASE
# ═══════════════════════════════════════════════════════════════
DATABASE_URL="postgresql://webswiftai:password@localhost:5432/webswiftai_dev"
# Direct URL bypasses pgBouncer for Prisma migrations
DIRECT_URL="postgresql://webswiftai:password@localhost:5432/webswiftai_dev"

# ═══════════════════════════════════════════════════════════════
# REDIS
# ═══════════════════════════════════════════════════════════════
REDIS_URL="redis://localhost:6379"
# Optional: Redis password for production
# REDIS_PASSWORD=""

# ═══════════════════════════════════════════════════════════════
# NEXTAUTH (apps/web)
# ═══════════════════════════════════════════════════════════════
NEXTAUTH_URL="http://localhost:3000"
# Generate: openssl rand -base64 32
NEXTAUTH_SECRET="replace-with-generated-secret"

# ═══════════════════════════════════════════════════════════════
# API SERVER (apps/api)
# ═══════════════════════════════════════════════════════════════
# Port the Express API listens on
API_PORT=4000
# Public URL of the API (used by Next.js for SSR fetches)
API_URL="http://localhost:4000"
# Internal secret for service-to-service calls (Next.js → API, AI Service → API)
# Generate: openssl rand -hex 32
API_INTERNAL_SECRET="replace-with-generated-secret"
# JWT signing secret for user tokens
# Generate: openssl rand -base64 64
JWT_SECRET="replace-with-generated-secret"
JWT_EXPIRES_IN="7d"
JWT_REFRESH_EXPIRES_IN="30d"

# ═══════════════════════════════════════════════════════════════
# AI ORCHESTRATION SERVICE (packages/ai-service)
# ═══════════════════════════════════════════════════════════════
AI_SERVICE_PORT=4001
# Secret key the API uses to authenticate requests to the AI service
# Must match what the API sends as X-Server-Key header
AI_SERVICE_SERVER_KEY="replace-with-generated-secret"
# URL the AI service calls back to on build complete
AI_SERVICE_WEBHOOK_URL="http://localhost:4000/api/v1/webhooks/builder"
# Base path for workspace directories
AI_SERVICE_WORKSPACE_PATH="./storage/workspaces"
AI_SERVICE_LOG_PATH="./storage/logs"
# Max concurrent build sessions (tune based on server RAM)
AI_SERVICE_MAX_CONCURRENT_SESSIONS=5

# ═══════════════════════════════════════════════════════════════
# NEXT.JS PUBLIC VARS (apps/web — prefix NEXT_PUBLIC_ for browser)
# ═══════════════════════════════════════════════════════════════
NEXT_PUBLIC_API_URL="http://localhost:4000"
NEXT_PUBLIC_APP_NAME="WebSwiftAI"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
# Stripe publishable key (safe to expose to browser)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=""
# reCAPTCHA site key (safe to expose)
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=""
# Google Analytics measurement ID
NEXT_PUBLIC_GA_MEASUREMENT_ID=""

# ═══════════════════════════════════════════════════════════════
# FILE STORAGE — Cloudflare R2 (S3-compatible)
# ═══════════════════════════════════════════════════════════════
# R2 is recommended: cheaper egress than S3, S3-compatible API
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME="webswiftai-storage"
# Public URL for the R2 bucket (custom domain or r2.dev URL)
R2_PUBLIC_URL="https://storage.yourplatform.com"
# R2 endpoint (format: https://{account_id}.r2.cloudflarestorage.com)
R2_ENDPOINT="https://your-account-id.r2.cloudflarestorage.com"

# ═══════════════════════════════════════════════════════════════
# EMAIL — Resend (recommended) or SMTP
# ═══════════════════════════════════════════════════════════════
# Use Resend for best deliverability. Falls back to SMTP if RESEND_API_KEY not set.
RESEND_API_KEY=""
# SMTP fallback (used if RESEND_API_KEY is empty)
SMTP_HOST="smtp.mailgun.org"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER=""
SMTP_PASS=""
FROM_EMAIL="noreply@yourplatform.com"
FROM_NAME="WebSwiftAI"
# Admin notification email (receives new user/payment alerts)
ADMIN_EMAIL="admin@yourplatform.com"

# ═══════════════════════════════════════════════════════════════
# PAYMENT GATEWAYS (stored in DB via plugin system, but env for webhooks)
# ═══════════════════════════════════════════════════════════════
# Stripe — primary gateway
STRIPE_PUBLISHABLE_KEY=""
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""

# PayPal — plugin
PAYPAL_CLIENT_ID=""
PAYPAL_CLIENT_SECRET=""
# "sandbox" for testing, "live" for production
PAYPAL_MODE="sandbox"

# ═══════════════════════════════════════════════════════════════
# SOCIAL AUTH (OAuth providers)
# ═══════════════════════════════════════════════════════════════
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
# GitHub (optional)
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""

# ═══════════════════════════════════════════════════════════════
# FIREBASE (optional — for generated websites with real-time features)
# ═══════════════════════════════════════════════════════════════
# System-wide Firebase project (used by all projects unless they have their own)
FIREBASE_PROJECT_ID=""
FIREBASE_API_KEY=""
FIREBASE_AUTH_DOMAIN=""
FIREBASE_STORAGE_BUCKET=""
FIREBASE_MESSAGING_SENDER_ID=""
FIREBASE_APP_ID=""
# Firebase Admin SDK (server-side — base64-encoded service account JSON)
FIREBASE_ADMIN_SERVICE_ACCOUNT_BASE64=""

# ═══════════════════════════════════════════════════════════════
# MONITORING & ERROR TRACKING
# ═══════════════════════════════════════════════════════════════
SENTRY_DSN=""
SENTRY_ENVIRONMENT="development"
# Sentry auth token for source map uploads (CI only)
SENTRY_AUTH_TOKEN=""

# ═══════════════════════════════════════════════════════════════
# SECURITY
# ═══════════════════════════════════════════════════════════════
# AES-256-GCM encryption key for sensitive DB fields (API keys, Firebase configs)
# Generate: openssl rand -hex 32
ENCRYPTION_KEY="replace-with-64-char-hex-string"
# reCAPTCHA v3 secret (server-side verification)
RECAPTCHA_SECRET_KEY=""

# ═══════════════════════════════════════════════════════════════
# PLATFORM CONFIG
# ═══════════════════════════════════════════════════════════════
APP_NAME="WebSwiftAI"
APP_URL="http://localhost:3000"
# "development" | "production" | "test"
NODE_ENV="development"
# Primary domain for subdomain routing (e.g., "webswiftai.app" → projects get "name.webswiftai.app")
PRIMARY_DOMAIN="localhost"
# Port for subdomain routing in dev (set to 3000 for local)
SUBDOMAIN_PORT="3000"

# ═══════════════════════════════════════════════════════════════
# RATE LIMITING
# ═══════════════════════════════════════════════════════════════
# Max API requests per minute per IP (unauthenticated)
RATE_LIMIT_PUBLIC=60
# Max API requests per minute per user (authenticated)
RATE_LIMIT_AUTHENTICATED=300
# Max build starts per hour per user
RATE_LIMIT_BUILDS_PER_HOUR=10

# ═══════════════════════════════════════════════════════════════
# FEATURE FLAGS (override DB settings for local dev)
# ═══════════════════════════════════════════════════════════════
# Set to "true" to skip email verification in development
SKIP_EMAIL_VERIFICATION="false"
# Set to "true" to enable installer wizard (auto-disabled after first run)
INSTALLER_ENABLED="true"
```

**Notes on sensitive variables:**
- `ENCRYPTION_KEY` — used for AES-256-GCM encryption of AI provider API keys, Firebase configs, and plugin configs stored in the database. Losing this key means losing access to all encrypted data. Back it up.
- `JWT_SECRET` — changing this invalidates all active user sessions.
- `AI_SERVICE_SERVER_KEY` — must match between `apps/api` and `packages/ai-service`. This is the only auth between these two services.
- `NEXTAUTH_SECRET` — changing this invalidates all NextAuth sessions.
