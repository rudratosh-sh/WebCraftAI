# KIRO MASTER PROMPT — WebSwiftAI Website Builder SaaS
### Stack: Next.js 15 · Express · Node.js · PostgreSQL/MySQL · Prisma
### Source Study: webby-104 (purchased CodeCanyon license)
### Mode: LEARN from Laravel patterns → BUILD fresh in Node.js. NOT a port. NOT a conversion.

---

## IMPORTANT FRAMING — READ THIS FIRST

You have the `webby-104` folder open in your workspace. This is a legally purchased product.
Your job is NOT to convert PHP to JavaScript line-by-line.
Your job IS to:
1. Deeply understand what features exist, how they work conceptually, what the data shapes are
2. Design a BETTER, CLEANER version using Node.js/Next.js patterns from scratch
3. Produce phased specification documents that a solo developer can implement

Think of this like an architect who studies an existing building to understand its layout and
purpose, then draws completely new blueprints for a better building.

---

## PHASE 0 — DEEP CODEBASE INTELLIGENCE SCAN

Before writing any spec, scan the following files in `webby-104` and extract understanding.
Do NOT copy code. Extract CONCEPTS, DATA SHAPES, BUSINESS LOGIC, and EVENT PATTERNS.

### 0.1 — Scan the Migration Files (database shape)
Location: `Install/database/migrations/`
There are 60+ migration files. Read ALL of them chronologically (they are date-stamped).
For each migration, extract: table name, columns, types, indexes, foreign keys, purpose.
Build a complete mental model of the database by the time you finish.

Key tables to understand deeply (discovered from structure analysis):
- `users` — has role, status, locale, build_credits, referral fields, avatar
- `projects` — UUID PKs, soft deletes, build fields, conversation_history,
  compacted_history, publishing fields, firebase fields, api_token, custom_domain, theme_preset
- `builders` — max_iterations, what is a "builder" vs a "project"?
- `plans` — max_projects, build_credits, subdomain_settings, firebase_settings,
  storage limits, custom_domains count, ai_provider fields
- `subscriptions` — billing cycle, gateway, status
- `transactions` — payment records with gateway info
- `plugins` — plugin registry with migrations field
- `system_settings` — encrypted JSON type — what settings live here?
- `ai_providers` — model pricing fields — understand pricing model
- `user_ai_settings` — per-user API keys for OpenAI, Anthropic, Grok, DeepSeek,
  ZhipuAI, sound settings
- `build_credit_usage` — builder_event_id, used_own_api_key (dual-mode: platform credits vs own key)
- `referral_codes`, `referrals`, `referral_credit_transactions` — full referral system
- `user_notifications` — in-app notifications
- `project_files` — Firebase-backed file storage per project
- `landing_sections`, `landing_items`, `landing_content` — editable landing page builder
- `audit_logs`, `cron_logs`, `sentry_pending_reports` — operations/monitoring
- `account_deletion_requests`, `data_export_requests`, `user_consents` — GDPR compliance

### 0.2 — Scan the Models
Location: `Install/app/Models/`
For each model, understand:
- Relationships (hasMany, belongsTo, morphTo etc.)
- Fillable fields / hidden fields
- Scopes and accessors
- Casts (especially JSON casts — reveal nested data shapes)
- Soft delete behavior
- Observer hooks (check Observers folder)

Pay special attention to:
- `Project.php` — the core entity, understand all its relationships and fields
- `Builder.php` — what IS a builder? Is it a configuration, a process, an AI model config?
- `Plan.php` — understand feature flags embedded in plan JSON fields
- `User.php` — understand the dual role (admin vs regular user)
- `AiProvider.php` — understand model pricing structure
- `Plugin.php` — understand plugin loading mechanism

### 0.3 — Scan the Events System (CRITICAL)
Location: `Install/app/Events/Builder/`
These events reveal the REAL-TIME COMMUNICATION PROTOCOL between the builder and the app:
- `BuilderActionEvent.php` — what data does an "action" carry?
- `BuilderCompleteEvent.php` — what signals completion?
- `BuilderErrorEvent.php` — error payload shape
- `BuilderMessageEvent.php` — streaming message content shape
- `BuilderStatusEvent.php` — status update payload
- `BuilderThinkingEvent.php` — thinking/reasoning phase data
- `BuilderToolCallEvent.php` — when AI calls a tool, what data?
- `BuilderToolResultEvent.php` — tool execution result shape

Also check `channels.php` to understand WebSocket channel naming conventions.
These events are broadcast via Laravel Reverb (WebSockets). In our rebuild, we'll use Socket.io.

### 0.4 — Scan the Services (BUSINESS LOGIC)
Location: `Install/app/Services/`
These are the heart of the application. For each service, understand:
- `BuilderService.php` — HOW does the app communicate with the external builder binary?
  This is the most important service. Read it completely. Understand:
  - How jobs are sent to the builder
  - How responses/events are received
  - How the builder proxy works
  - What the builder binary expects as input
  - What format it returns data in

- `BuildCreditService.php` — credit calculation, deduction, platform credits vs own API key logic
- `DomainVerificationService.php` — DNS verification flow, SSL provisioning trigger
- `DomainSettingService.php` — nginx config generation (see views/nginx/custom-domain.blade.php)
- `FirebaseService.php` + `FirebaseAdminService.php` — Firebase role in architecture
- `InternalAiService.php` — what is "internal AI" vs the builder AI?
- `LandingPageService.php` — how the editable landing page works
- `PluginManager.php` — plugin loading, activation, API registration
- `ProjectFileService.php` — project file management with Firebase
- `ReferralService.php` + `ReferralRedemptionService.php` — referral credit logic
- `TemplateClassifierService.php` — how templates are categorized/suggested

### 0.5 — Scan the Controllers (API SURFACE)
Location: `Install/app/Http/Controllers/`
Read ALL controllers and list every route they expose. Pay attention to:
- `BuilderProxyController.php` — proxy routes to builder binary
- `BuilderWebhookController.php` — incoming webhooks FROM builder binary
- `ChatController.php` — chat API endpoints and request/response shapes
- `ProjectPublishController.php` — publish pipeline API
- `ProjectCustomDomainController.php` — domain management API
- `ProjectFileController.php` — file upload/management API
- `ProjectFirebaseController.php` — Firebase-specific endpoints
- `BillingController.php` — billing flow (subscription, upgrade, portal)
- `PaymentGatewayController.php` — generic payment handler
- Admin controllers — understand every admin capability

### 0.6 — Scan the Routes
Location: `Install/routes/`
Read `api.php`, `web.php`, `auth.php`, `channels.php`.
Build a complete URL map with: method, path, controller, middleware, auth requirement.

### 0.7 — Scan the Frontend TypeScript Types (DATA CONTRACTS)
Location: `Install/resources/js/types/`
These TypeScript files are GOLD — they reveal the exact data shapes the frontend expects:
- `builder.ts` — builder state, events, tool calls, thinking steps
- `chat.ts` — chat message structure, conversation shape
- `inspector.ts` — preview inspector data shape
- `notifications.ts` — notification payload shapes
- `billing.d.ts` — subscription, plan, transaction shapes
- `admin.d.ts` — admin-specific data shapes
- `global.d.ts` — shared page props (Inertia shared data)

### 0.8 — Scan the Frontend Hooks (BEHAVIOR PATTERNS)
Location: `Install/resources/js/hooks/`
These hooks reveal real-time behavior and UX patterns:
- `useBuilderChat.ts` — AI chat interaction logic (most important)
- `useBuilderPusher.ts` + `useBuilderReverb.ts` — two WebSocket implementations (study both)
- `useBuildCredits.ts` — credit display/deduction in UI
- `useChatHistory.ts` — conversation history management
- `useChatFileUpload.ts` — file upload in chat context
- `usePreviewInspector.ts` — click-to-inspect in preview iframe
- `usePreviewThemeSync.ts` + `usePreviewThemeInjection.ts` — theme syncing to preview
- `useThumbnailCapture.ts` — how project thumbnails are captured
- `useUserChannel.ts` — user-specific real-time channel
- `useSessionReconnection.ts` — WebSocket reconnection logic

### 0.9 — Scan the Console Commands (BACKGROUND JOBS)
Location: `Install/app/Console/Commands/`
These are scheduled cron jobs. Understand what each one does:
- `CheckStaleBuildSessions.php` — what is a "stale" build session?
- `CleanBuilderWorkspaces.php` — workspace cleanup (what ARE workspaces?)
- `ManageSubscriptions.php` — subscription lifecycle management
- `ProcessAccountDeletions.php` — scheduled account deletion
- `ProvisionCustomDomainSsl.php` — SSL cert provisioning cron
- `PruneAuditLogs.php`, `PruneCronLogs.php`, `PruneDataExports.php` — data retention
- `PurgeOldTrashedProjects.php` — soft-deleted project cleanup
- `RefreshInternalAiContent.php` — what internal AI content gets refreshed?
- `ResetBuildCredits.php` — monthly credit reset logic

### 0.10 — Builder Binary Architecture (FULLY REVERSE-ENGINEERED — READ THIS CAREFULLY)

⚠️ CONFIRMED FACTS — We have analyzed the actual binary. Do NOT guess or infer. Use these facts.

**What the binary IS:**
- A 26MB compiled **Go language** HTTP server (not Node.js, not PHP, not Python)
- Three platform builds: `webby-builder-macos` (ARM64), `webby-builder-linux` (x64), `webby-builder-arm64`
- Runs as a completely separate process from Laravel on **port 8080**
- Laravel is just a billing/auth shell. This binary IS the product's brain.

**The binary's confirmed HTTP API surface (extracted from binary strings):**
```
POST  /build/:session_id        ← Start an AI build session with a prompt
POST  /chat/:session_id         ← Send a follow-up chat message to existing session
GET   /files/:session_id        ← Get all workspace files for a session
GET   /status/:session_id       ← Get current build status
POST  /stop/:session_id         ← Stop a running build
POST  /reset/:session_id        ← Reset a session
POST  /cleanup-workspaces       ← Clean up old/stale workspaces
GET   /files-workspace/:id      ← Get workspace file tree
GET   /theme-workspace/:id      ← Get theme preset info
GET   /build-workspace/:id      ← Get build output/compiled result
```

**Authentication between Laravel and binary:**
- `X-Server-Key` header — secret key that Laravel sends to verify requests to the binary
- `X-Build-Status` header — binary sends build status back to Laravel

**What the binary does internally (EXACT flow confirmed from strings):**
```
Step 1: Receive POST /build/{session_id} from Laravel
Step 2: Create workspace: ./storage/workspaces/{session_id}/
Step 3: Initialize workspace from template OR from scratch
         → Copies a base React/Vite/Tailwind template into workspace
         → Downloads template from Laravel API: GET {laravel}/api/templates/{id}
Step 4: Enter AI agent loop (max_iterations times):
         a. Build messages array from conversation history
         b. Call AI provider API with TOOL-CALLING enabled
         c. Stream response — parse for text chunks AND tool calls
         d. For each tool call, execute it against workspace filesystem
         e. Emit real-time event to Pusher (thinking/tool_call/tool_result/action/status)
         f. Append AI response + tool results to conversation history
         g. Repeat until AI returns stop_reason=end_turn OR max_iterations hit
Step 5: Run `npm install` in workspace (if node_modules missing)
Step 6: Run `npm run build` in workspace → produces dist/ folder
Step 7: On build success/failure → call Laravel webhook (BuilderWebhookController)
Step 8: Emit BuilderCompleteEvent or BuilderErrorEvent via Pusher
```

**Confirmed: The generated websites are React apps — NOT plain HTML:**
```
Stack of EVERY generated website:
  React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui + lucide-react

Protected files the AI is NEVER allowed to touch:
  vite.config.ts, vite.config.js
  tsconfig.json
  package.json, package-lock.json
  index.html
  src/main.tsx
  src/index.css
  postcss.config.js

Auto-excluded from file scanning:
  node_modules/    dist/    .* (hidden files)
```

**Confirmed AI tools the agent has access to:**
```typescript
// These tool names are confirmed from binary strings:
"create_file"     // Create new file in workspace
"edit_file"       // Edit existing file (str_replace style: old_content → new_content)
"read_file"       // Read a file's contents
"list_files"      // List files in workspace or subdirectory
"delete_file"     // Delete a file
"rename_file"     // Move/rename a file (from → to)
// Batch tool:
"batchEditFiles"  // Edit multiple files in one operation (confirmed from strings)
// Analysis tools:
"analyzeProject"  // Analyze project structure
"listComponents"  // List React components in src/components/
"fetchTemplates"  // Fetch available templates from Laravel API
// Validation:
"validateTypeScript" // Run esbuild TypeScript validation (NOT full tsc)
                     // Checks for syntax errors without running full tsc
                     // Skips if node_modules not found
```

**Confirmed AI providers (model names extracted from binary):**
```
OpenAI:     gpt-4o, gpt-4o-mini, gpt-4.1, gpt-4.1-mini, gpt-4.1-nano, gpt-4-turbo, gpt-4.5-preview
Anthropic:  claude-opus-4-5, claude-haiku-4-5, claude-sonnet-4-5, claude-opus-4-0
DeepSeek:   deepseek-chat
Grok:       grok-2  (via https://api.x.ai/v1)
ZhipuAI:    glm-4   (via their API)
```

**Confirmed: Pusher is used for real-time events (NOT Laravel Reverb directly):**
```
The binary sends events to Pusher directly using pusher-http-go library.
Event channels appear to be: /apps/{app_id}/channels/{channel}/users
                              /apps/{app_id}/events
Pusher auth fields confirmed: auth_timestamp, auth_signature, socket_id
```

**Confirmed key config fields the binary reads:**
```
workspace_id      — unique ID per build session
theme_preset      — which theme preset to apply
max_iterations    — maximum AI loop iterations (set per Builder config in admin)
workspace_path    — base path: ./storage/workspaces/
download_url      — URL to download template ZIP from Laravel
```

**Confirmed: Conversation history compaction:**
```
Binary strings show: "Summarizing conversation history..."
                     "Context compacted"
                     "compaction_delta"
                     "compact_20260112"
When conversation gets too long, binary summarizes old messages
to save tokens. This is stored as compacted_history in the DB.
```

**Confirmed log output format:**
```
iteration%s=%s     — logs each AI iteration
prompt_tokens%s=%v — logs token usage
files_changed%s=%v — logs how many files were changed
sessions_removed%s — logs workspace cleanup
remaining_credits  — logs credits after build
tool_calls%s=%v    — logs number of tool calls made
```

**In our rebuild — `packages/ai-service/` in TypeScript/Node.js:**
We build this as our OWN service with:
- Express HTTP server on port 4001 (same API surface as above)
- Same tool definitions, same flow, same workspace concept
- Same npm install + npm run build step
- Socket.io instead of Pusher for events
- TypeScript instead of Go
- Full source control — no black box
- We can read, debug, and modify every line

This is the MOST IMPORTANT package in the monorepo. Everything else is plumbing.
The quality of the AI agent loop, the system prompts, and the tool implementations
determines whether the product is good or mediocre.

### 0.11 — Scan the Plugin System
Location: `Install/app/Plugins/PaymentGateways/`
- `BankTransfer/plugin.json` + `BankTransferPlugin.php` — plugin manifest format
- `PayPal/plugin.json` + `PayPalPlugin.php` — plugin implementation

Also scan:
- `Install/app/Contracts/Plugin.php` — plugin interface
- `Install/app/Contracts/PaymentGatewayPlugin.php` — payment plugin interface
- `Install/app/Services/PluginManager.php` — plugin loading mechanism

### 0.12 — Scan the Frontend Page Components
Location: `Install/resources/js/pages/`
Note from build assets in `public/build/assets/`:
- Admin pages: AiProviders, Builders, Plans, Plugins, Settings, Users, Subscriptions,
  Transactions, Referrals, Cronjobs
- User pages: Chat, Projects (list + create), Billing, Profile, FileManager, Database
- Auth pages: Login, Register, ForgotPassword, ResetPassword, VerifyEmail
- Builder-specific: AppPreview, ProjectSettingsPanel
- Landing: full editable landing page system

### 0.13 — Scan the Language Files (Feature Discovery)
Location: `Install/lang/en/`
Read ALL English JSON language files — they reveal every user-facing feature string:
- `admin.json` — every admin UI string (reveals all admin features)
- `billing.json` — every billing UI string (payment flows, subscription states)
- `chat.json` — every chat/builder UI string (AI interaction patterns)
- `projects.json` — every project management string
- `notifications.json` — every notification message type
- `files.json` — file manager feature set
- `internal_ai.json` — internal AI feature strings
- `themes.json` — theme/styling features

---

## PHASE 0 OUTPUT — INTELLIGENCE REPORT

After completing the scan above, produce a structured Intelligence Report:

```
## INTELLIGENCE REPORT

### A. Complete Database Schema
[List every table, every column, types, relationships, indexes]

### B. Complete API Surface
[List every endpoint: METHOD /path → Controller@method [middleware]]

### C. Real-time Event Protocol
[List every WebSocket event type and payload shape]

### D. Builder Binary Communication Protocol
[Describe exactly how Laravel talks to/from the builder binary]

### E. Plugin System Architecture
[Describe the plugin manifest format and loading mechanism]

### F. Subscription & Credits System
[Describe plan limits, credit types, billing flows, payment gateways]

### G. Key Business Rules Discovered
[List important business logic: e.g., "users can use own API keys bypassing platform credits",
"projects are soft-deleted then purged after X days", etc.]

### H. Firebase Architecture
[How Firebase is used — real-time DB? Storage? Auth? What exactly?]

### I. Identified Gaps / Problems in Webby
[Things we should do BETTER or DIFFERENTLY in our rebuild]

### J. Technology Mapping (Laravel → Node.js)
[Map each Laravel component to its Node.js equivalent in our stack]
```

---

## TARGET ARCHITECTURE — OUR NODE.JS REBUILD

### Mandatory Technology Stack (Fixed — Do Not Change)

| Component | Technology | Version | Purpose |
|---|---|---|---|
| Frontend Framework | Next.js | 15 (App Router) | All UI — dashboard, admin, landing |
| UI Runtime | React | 19 | Component rendering |
| Styling | Tailwind CSS | 3.x | All styling |
| UI Components | shadcn/ui | Latest | Component library (same as Webby uses) |
| API Server | Express.js | 5.x | REST API (separate from Next.js) |
| AI Orchestration | Node.js Service | 22 LTS | Our version of the builder binary |
| Database | PostgreSQL 16 OR MySQL 8 | Either | Pick best after schema analysis |
| ORM | Prisma | 6.x | Schema-first, type-safe |
| Real-time | Socket.io | 4.x | Replaces Laravel Reverb |
| Job Queue | BullMQ | 5.x | Background jobs (replaces Laravel Queue) |
| Cache | Redis | 7.x | Sessions, queue, caching |
| File Storage | Cloudflare R2 / AWS S3 | — | Object storage (via SDK) |
| Email | Nodemailer | — | With Resend as provider |
| Payments | Stripe (primary) | — | + Plugin system for others |
| Auth | NextAuth.js | v5 | Session management |
| Type Safety | TypeScript | 5.x | Everywhere — no plain JS |
| Testing | Vitest + Playwright | — | Unit + E2E |
| Monorepo | Turborepo | — | If multi-service, else single Next.js app |
| Container | Docker + Compose | — | Local dev + production |
| Process Manager | PM2 | — | Production process management |

### Architecture Decision (Guided by What You Find in Scan)

Based on your scan of the builder binary and service communication, propose ONE architecture:

**Proposed: Dual-Service Architecture**
```
┌─────────────────────────────────────────┐
│           NEXT.JS APP (Port 3000)        │
│  • All pages (dashboard, admin, auth)   │
│  • Next.js API routes for simple ops    │
│  • Connects to Express API for data     │
└──────────────┬──────────────────────────┘
               │ HTTP / REST
┌──────────────▼──────────────────────────┐
│         EXPRESS API (Port 4000)          │
│  • All business logic                   │
│  • Auth middleware                      │
│  • Database via Prisma                  │
│  • BullMQ job dispatch                  │
│  • Socket.io server (same process)      │
└──────────────┬──────────────────────────┘
               │ BullMQ Jobs + HTTP
┌──────────────▼──────────────────────────┐
│      AI ORCHESTRATION SERVICE (Port 4001)│
│  • Replaces the builder binary           │
│  • Manages AI provider connections       │
│  • Runs multi-step agentic workflows     │
│  • Manages workspace files per session   │
│  • Emits Socket.io events back to API    │
└─────────────────────────────────────────┘
               │ Prisma
┌──────────────▼──────────────────────────┐
│      PostgreSQL / MySQL + Redis          │
└─────────────────────────────────────────┘
```

Validate or revise this architecture based on your scan findings.

---

## SPEC DOCUMENTS TO PRODUCE

After the Intelligence Report, produce the following documents in order.
Each document must be self-contained, implementable without referencing others.

---

# DOCUMENT 1 — SYSTEM ARCHITECTURE & FOLDER STRUCTURE

## 1.1 Final Architecture Diagram
[ASCII diagram of all services, ports, communication flows]

## 1.2 Monorepo Structure
Produce the COMPLETE folder structure for the project.
Every folder and key file must be listed and explained.

Use this as a starting point, but revise based on your scan:

```
webswiftai/                           # Monorepo root
├── apps/
│   ├── web/                        # Next.js 15 app
│   │   ├── app/
│   │   │   ├── (auth)/             # Auth pages group
│   │   │   │   ├── login/
│   │   │   │   ├── register/
│   │   │   │   ├── forgot-password/
│   │   │   │   ├── reset-password/
│   │   │   │   └── verify-email/
│   │   │   ├── (marketing)/        # Public landing pages
│   │   │   │   ├── page.tsx        # Main landing page
│   │   │   │   ├── pricing/
│   │   │   │   ├── features/
│   │   │   │   └── blog/
│   │   │   ├── dashboard/          # Authenticated user area
│   │   │   │   ├── page.tsx        # Project list
│   │   │   │   ├── projects/
│   │   │   │   │   ├── new/        # Create project
│   │   │   │   │   └── [id]/
│   │   │   │   │       ├── page.tsx
│   │   │   │   │       └── settings/
│   │   │   │   ├── chat/
│   │   │   │   │   └── [projectId]/
│   │   │   │   │       └── page.tsx  # THE BUILDER/CHAT UI
│   │   │   │   ├── preview/
│   │   │   │   │   └── [projectId]/
│   │   │   │   ├── files/          # File manager
│   │   │   │   ├── billing/
│   │   │   │   ├── referral/
│   │   │   │   └── settings/
│   │   │   ├── admin/              # Admin panel
│   │   │   │   ├── page.tsx        # Overview dashboard
│   │   │   │   ├── users/
│   │   │   │   ├── plans/
│   │   │   │   ├── ai-builders/    # AI provider / builder config
│   │   │   │   ├── ai-providers/
│   │   │   │   ├── subscriptions/
│   │   │   │   ├── transactions/
│   │   │   │   ├── plugins/
│   │   │   │   ├── templates/
│   │   │   │   ├── referrals/
│   │   │   │   ├── languages/
│   │   │   │   ├── cronjobs/
│   │   │   │   └── settings/       # All system settings tabs
│   │   │   ├── install/            # Installer wizard
│   │   │   ├── p/                  # Published project hosting
│   │   │   │   └── [subdomain]/
│   │   │   │       └── [...path]/
│   │   │   └── api/                # Next.js API routes (thin layer only)
│   │   ├── components/
│   │   │   ├── ui/                 # shadcn/ui components
│   │   │   ├── admin/              # Admin-specific components
│   │   │   ├── builder/            # Chat + preview components
│   │   │   │   ├── ChatPanel.tsx
│   │   │   │   ├── ChatMessage.tsx
│   │   │   │   ├── BuilderThinking.tsx
│   │   │   │   ├── BuilderToolCall.tsx
│   │   │   │   ├── PreviewFrame.tsx
│   │   │   │   ├── PreviewInspector.tsx
│   │   │   │   ├── ProjectSettingsPanel.tsx
│   │   │   │   └── ThumbnailCapture.tsx
│   │   │   ├── billing/
│   │   │   ├── projects/
│   │   │   ├── landing/            # Editable landing page components
│   │   │   └── shared/
│   │   ├── hooks/
│   │   │   ├── useBuilderSocket.ts # Socket.io hook (replaces useBuilderReverb)
│   │   │   ├── useBuilderChat.ts
│   │   │   ├── useBuildCredits.ts
│   │   │   ├── useChatHistory.ts
│   │   │   ├── useChatFileUpload.ts
│   │   │   ├── usePreviewInspector.ts
│   │   │   ├── usePreviewThemeSync.ts
│   │   │   ├── useThumbnailCapture.ts
│   │   │   └── useUserChannel.ts
│   │   ├── lib/
│   │   │   ├── api-client.ts       # Typed fetch wrapper for Express API
│   │   │   ├── socket-client.ts    # Socket.io client singleton
│   │   │   ├── auth.ts             # NextAuth config
│   │   │   ├── currency.ts
│   │   │   ├── markdown.ts
│   │   │   └── utils.ts
│   │   └── types/                  # All TypeScript types (mirror from Webby)
│   │       ├── builder.ts
│   │       ├── chat.ts
│   │       ├── billing.ts
│   │       ├── admin.ts
│   │       ├── inspector.ts
│   │       ├── notifications.ts
│   │       └── index.ts
│   │
│   └── api/                        # Express API server
│       ├── src/
│       │   ├── index.ts            # Server entry, Socket.io init
│       │   ├── routes/
│       │   │   ├── auth.routes.ts
│       │   │   ├── project.routes.ts
│       │   │   ├── chat.routes.ts
│       │   │   ├── builder.routes.ts
│       │   │   ├── billing.routes.ts
│       │   │   ├── files.routes.ts
│       │   │   ├── templates.routes.ts
│       │   │   ├── domains.routes.ts
│       │   │   ├── admin.routes.ts
│       │   │   ├── referral.routes.ts
│       │   │   └── webhooks.routes.ts
│       │   ├── controllers/
│       │   ├── services/
│       │   │   ├── builder.service.ts      # Core: orchestrates AI builds
│       │   │   ├── buildCredit.service.ts
│       │   │   ├── domain.service.ts
│       │   │   ├── project.service.ts
│       │   │   ├── subscription.service.ts
│       │   │   ├── notification.service.ts
│       │   │   ├── referral.service.ts
│       │   │   ├── file.service.ts
│       │   │   ├── landing.service.ts
│       │   │   ├── template.service.ts
│       │   │   └── audit.service.ts
│       │   ├── middleware/
│       │   │   ├── auth.middleware.ts
│       │   │   ├── admin.middleware.ts
│       │   │   ├── plan.middleware.ts      # Enforce plan limits
│       │   │   ├── credits.middleware.ts   # Check build credits
│       │   │   └── rateLimit.middleware.ts
│       │   ├── jobs/                       # BullMQ job definitions
│       │   │   ├── checkStaleSessions.job.ts
│       │   │   ├── cleanWorkspaces.job.ts
│       │   │   ├── manageSubscriptions.job.ts
│       │   │   ├── processAccountDeletion.job.ts
│       │   │   ├── provisionSsl.job.ts
│       │   │   ├── pruneData.job.ts
│       │   │   ├── resetBuildCredits.job.ts
│       │   │   └── processDataExport.job.ts
│       │   ├── events/                     # Socket.io event emitters
│       │   │   ├── builder.events.ts       # BuilderAction, Complete, Error, etc.
│       │   │   ├── notification.events.ts
│       │   │   └── credits.events.ts
│       │   ├── plugins/                    # Plugin system
│       │   │   ├── PluginManager.ts
│       │   │   ├── contracts/
│       │   │   │   ├── Plugin.interface.ts
│       │   │   │   └── PaymentGateway.interface.ts
│       │   │   └── gateways/
│       │   │       ├── stripe/
│       │   │       ├── paypal/
│       │   │       └── bank-transfer/
│       │   └── lib/
│       │       ├── prisma.ts
│       │       ├── redis.ts
│       │       ├── queue.ts
│       │       ├── storage.ts
│       │       └── mailer.ts
│       └── prisma/
│           ├── schema.prisma
│           └── migrations/
│
├── packages/
│   ├── ai-service/                 # AI Orchestration Service (replaces builder binary)
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── orchestrator.ts     # Main AI orchestration loop
│   │   │   ├── providers/          # AI provider adapters
│   │   │   │   ├── openai.ts
│   │   │   │   ├── anthropic.ts
│   │   │   │   ├── deepseek.ts
│   │   │   │   └── grok.ts
│   │   │   ├── tools/              # AI tool implementations
│   │   │   │   ├── createFile.tool.ts
│   │   │   │   ├── editFile.tool.ts
│   │   │   │   ├── readFile.tool.ts
│   │   │   │   └── runCommand.tool.ts
│   │   │   ├── workspace.ts        # Per-session workspace management
│   │   │   └── events.ts           # Events emitted back to API
│   │   └── package.json
│   │
│   ├── shared-types/               # Shared TypeScript types
│   │   ├── src/
│   │   │   ├── builder.types.ts
│   │   │   ├── api.types.ts
│   │   │   ├── billing.types.ts
│   │   │   └── events.types.ts
│   │   └── package.json
│   │
│   └── email-templates/            # React Email templates
│       ├── src/
│       │   ├── subscription-activated.tsx
│       │   ├── subscription-cancelled.tsx
│       │   ├── subscription-expired.tsx
│       │   ├── subscription-renewal-reminder.tsx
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
├── package.json
└── .env.example
```

## 1.3 Environment Variables
List every environment variable needed. Group by service. Include description and example value.

---

# DOCUMENT 2 — COMPLETE DATABASE SCHEMA (Prisma)

## 2.1 Database Choice Recommendation
Based on your scan, recommend PostgreSQL or MySQL with justification.
Default to PostgreSQL unless there's a strong reason for MySQL.

## 2.2 Complete Prisma Schema

Write the COMPLETE `schema.prisma` file. Every model, every field, every relationship.
Base this on your migration scan from Phase 0.1.

Include ALL of the following models (add more based on scan):

```prisma
// ============================================================
// CORE SYSTEM
// ============================================================

model SystemSetting {
  // Key-value store for all platform configuration
  // Encrypted JSON fields for sensitive settings (API keys)
  // Mirrors webby's system_settings table with encrypted_json type
}

model Language {
  // Multi-language support
  // Webby supports: ar, de, en, fr, id, it, ja, pt, ru, zh
}

model AuditLog {
  // All important actions logged with actor, resource, metadata
  // Prunable (cron job deletes old entries)
}

model CronLog {
  // Tracks cron job execution history and results
}

// ============================================================
// USERS & AUTH
// ============================================================

model User {
  // Fields from scan: id, name, email, password, role (admin/user),
  // status (active/suspended/banned), avatar, locale, email_verified_at,
  // build_credits (remaining), referral_code_id, referred_by_id,
  // account_deletion_requested_at, stripe_customer_id
  // Relationships: projects, subscription, transactions, aiSettings,
  // notifications, referralCode, referrals, buildCreditUsage,
  // consents, dataExportRequests, accountDeletionRequests
}

model UserAiSettings {
  // Per-user API keys for all AI providers (encrypted)
  // openai_api_key, anthropic_api_key, grok_api_key,
  // deepseek_api_key, zhipu_api_key
  // sound_settings (JSON: chat sounds preferences)
  // Allows users to use own API keys (bypasses platform credits)
}

model UserConsent {
  // GDPR consent tracking
  // Consent types: cookies, marketing, analytics
}

model DataExportRequest {
  // GDPR data export requests
  // status: pending/processing/completed/failed
  // download_url, expires_at
}

model AccountDeletionRequest {
  // Scheduled account deletion (not immediate)
  // scheduled_deletion_at, cancellation_token
}

// ============================================================
// PLANS & BILLING
// ============================================================

model Plan {
  // id, name, description, price_monthly, price_yearly
  // is_popular, is_active, sort_order
  // Limits:
  //   max_projects (-1 = unlimited)
  //   max_build_credits (per month)
  //   max_storage_gb
  //   max_custom_domains
  //   subdomain_enabled (bool)
  //   custom_domain_enabled (bool)
  //   firebase_enabled (bool)
  //   max_firebase_projects
  // AI settings per plan:
  //   allowed_ai_providers (JSON array of provider IDs or "all")
  //   ai_provider_id (default provider for this plan)
  // Templates: plan_template junction table (which templates available)
}

model Subscription {
  // user_id, plan_id
  // status: active/cancelled/expired/paused/trialing
  // gateway: stripe/paypal/bank_transfer (matches plugin system)
  // gateway_subscription_id
  // current_period_start, current_period_end
  // cancelled_at, cancellation_reason
  // trial_ends_at
}

model Transaction {
  // Payment records
  // user_id, subscription_id (nullable)
  // gateway, gateway_transaction_id
  // amount, currency, status
  // type: subscription/upgrade/one_time
  // metadata (JSON: gateway-specific data)
}

model Plugin {
  // Plugin registry
  // name, slug, version, type: payment_gateway/feature
  // is_active, config (JSON: plugin configuration)
  // migrations (JSON: migration history for plugin DB changes)
  // manifest (JSON: plugin.json contents)
}

// ============================================================
// AI PROVIDERS
// ============================================================

model AiProvider {
  // AI provider configurations (admin-managed)
  // name, slug: openai/anthropic/deepseek/grok/zhipu
  // api_key (encrypted), base_url, is_active
  // Model pricing:
  //   models (JSON: [{name, input_price_per_1k, output_price_per_1k, context_window}])
  //   default_model
}

model BuildCreditUsage {
  // Every AI build event tracked for billing
  // user_id, project_id, builder_event_id
  // credits_used, tokens_input, tokens_output
  // ai_provider, model_name
  // used_own_api_key (bool: bypasses platform credits)
  // session_id, cost_usd
}

// ============================================================
// BUILDER / PROJECTS
// ============================================================

model Builder {
  // Builder configuration (admin-created AI builder configs)
  // name, description, icon
  // max_iterations (how many AI steps per build)
  // system_prompt_override (optional)
  // is_active, is_default
  // Webby admin can configure multiple builders with different AI models
}

model Project {
  // THE CORE ENTITY — use UUID as primary key (webby does this)
  // user_id, name, description
  // status: idle/building/built/published/error/deleted
  // initial_prompt (first message that created the project)
  //
  // Build fields:
  //   current_build_session_id (active builder session)
  //   build_status: idle/queued/running/completed/failed
  //   last_built_at
  //
  // Publishing fields:
  //   is_published (bool)
  //   published_at
  //   subdomain (unique per platform)
  //   custom_domain_id (FK to CustomDomain)
  //   published_url (final URL)
  //
  // Conversation:
  //   conversation_history (JSON: full chat history)
  //   compacted_history (JSON: summarized older history for token savings)
  //
  // Firebase integration:
  //   firebase_project_id
  //   firebase_storage_bucket
  //   firebase_admin_service_account (encrypted JSON)
  //
  // Config:
  //   theme_preset (slug)
  //   api_token (for project API access)
  //   template_id (FK to Template, if started from template)
  //
  // Thumbnail:
  //   thumbnail_url
  //
  // Soft deletes: deleted_at
  // Timestamps: created_at, updated_at, deleted_at
}

model ProjectFile {
  // Files associated with a project
  // project_id, user_id
  // name, path, size, mime_type
  // storage_provider: local/s3/r2/firebase
  // storage_key, public_url
  // file_type: asset/config/export
}

model Template {
  // Pre-built project templates
  // name, description, preview_image_url
  // keywords (JSON array — for template classifier AI)
  // is_system (bool: built-in vs user-created)
  // is_active
  // sort_order
  // structure (JSON: the actual template content/config)
  // Plan association: plan_template (junction)
}

// ============================================================
// CUSTOM DOMAINS
// ============================================================

model CustomDomain {
  // project_id, user_id
  // domain (e.g., "mysite.com")
  // verification_status: pending/verified/failed
  // ssl_status: none/provisioning/active/failed
  // ssl_certificate (encrypted JSON: cert + key)
  // ssl_expires_at
  // cname_target (what the domain should CNAME to)
  // last_checked_at
  // nginx_config (JSON: generated nginx config)
}

// ============================================================
// REFERRAL SYSTEM
// ============================================================

model ReferralCode {
  // user_id (owner), code (unique string)
  // is_active, usage_count
  // credits_per_referral (how many build credits given)
}

model Referral {
  // referrer_id (user who shared the code)
  // referee_id (user who used the code)
  // referral_code_id
  // status: pending/completed/rewarded
  // rewarded_at
}

model ReferralCreditTransaction {
  // referral_id, user_id
  // amount (credits), type: earned/spent
  // description, balance_after
}

// ============================================================
// NOTIFICATIONS
// ============================================================

model UserNotification {
  // in-app notifications
  // user_id, type, title, body
  // is_read, read_at
  // action_url (optional deep link)
  // metadata (JSON: extra data)
}

// ============================================================
// LANDING PAGE BUILDER
// ============================================================

model LandingSection {
  // Editable sections of the platform's own landing page
  // type: hero/features/pricing/testimonials/faq/cta
  // sort_order, is_visible
}

model LandingItem {
  // Items within a landing section
  // section_id, type, sort_order
  // content (JSON: item content varies by type)
}

model LandingContent {
  // Key-value content store for landing page
  // key (e.g., "hero.headline"), value, locale
}

// ============================================================
// SENTRY / ERROR TRACKING
// ============================================================

model SentryPendingReport {
  // Queued Sentry error reports
  // payload (JSON), created_at
  // Flushed by FlushSentryReports cron
}
```

## 2.3 Database Indexes Strategy
For each table, specify which fields need indexes and why.
Pay special attention to:
- Lookup patterns (user_id on every user-owned table)
- Unique constraints (project subdomain, custom domain)
- Composite indexes for common queries

## 2.4 Seed Data
Define seed data for development:
- 1 super admin user
- 3 plans (Free, Pro, Business) with realistic limits
- 2-3 AI providers (OpenAI, Anthropic) with model configs
- 1 default Builder configuration
- 5 starter templates
- System settings defaults

---

# DOCUMENT 3 — COMPLETE API SPECIFICATION

## 3.1 API Design Principles
- All endpoints prefixed with `/api/v1/`
- JWT Bearer token authentication (except public endpoints)
- Consistent error response format: `{ error: { code, message, details? } }`
- Consistent success response: `{ data: T, meta?: { pagination } }`
- All timestamps in ISO 8601
- All IDs as strings (UUIDs for user-facing resources)

## 3.2 Complete Endpoint Registry

Document every endpoint using this format:

```
### [METHOD] /api/v1/[path]
Auth: public | jwt | jwt+admin
Rate Limit: N requests per M seconds per IP/user
Request: { body schema }
Response 200: { response schema }
Response 4xx: { error codes }
Business Logic:
  Step 1: ...
  Step 2: ...
Side Effects: (emails sent, events emitted, jobs queued)
```

### Group 1 — Authentication
```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
POST /api/v1/auth/verify-email
POST /api/v1/auth/resend-verification
GET  /api/v1/auth/me
POST /api/v1/auth/social/:provider (Google, GitHub)
```

### Group 2 — User Profile
```
GET  /api/v1/profile
PUT  /api/v1/profile
PUT  /api/v1/profile/password
PUT  /api/v1/profile/avatar
DELETE /api/v1/profile/avatar
GET  /api/v1/profile/ai-settings
PUT  /api/v1/profile/ai-settings
GET  /api/v1/profile/notifications
PUT  /api/v1/profile/notifications/read
DELETE /api/v1/profile/notifications/:id
POST /api/v1/profile/export-data (GDPR)
POST /api/v1/profile/request-deletion (GDPR)
POST /api/v1/profile/cancel-deletion (GDPR)
GET  /api/v1/profile/consents
PUT  /api/v1/profile/consents
```

### Group 3 — Projects
```
GET    /api/v1/projects
POST   /api/v1/projects
GET    /api/v1/projects/:id
PUT    /api/v1/projects/:id
DELETE /api/v1/projects/:id
POST   /api/v1/projects/:id/restore (undelete)
POST   /api/v1/projects/:id/duplicate
GET    /api/v1/projects/:id/files
POST   /api/v1/projects/:id/thumbnail
```

### Group 4 — Builder / Chat (MOST IMPORTANT)
```
GET    /api/v1/projects/:id/chat/history
POST   /api/v1/projects/:id/chat/message
       Body: { message: string, attachments?: File[] }
       Response: 202 Accepted (build starts async via Socket.io events)

DELETE /api/v1/projects/:id/chat/history
POST   /api/v1/projects/:id/chat/compact (compact old history)
GET    /api/v1/projects/:id/build/status
POST   /api/v1/projects/:id/build/stop

GET    /api/v1/projects/:id/build-credits
```

### Group 5 — Publishing
```
POST   /api/v1/projects/:id/publish
POST   /api/v1/projects/:id/unpublish
GET    /api/v1/projects/:id/publish/status
PUT    /api/v1/projects/:id/subdomain
```

### Group 6 — Custom Domains
```
GET    /api/v1/projects/:id/domain
POST   /api/v1/projects/:id/domain
DELETE /api/v1/projects/:id/domain
POST   /api/v1/projects/:id/domain/verify
GET    /api/v1/projects/:id/domain/ssl-status
```

### Group 7 — File Manager
```
GET    /api/v1/projects/:id/files
POST   /api/v1/projects/:id/files/upload
POST   /api/v1/projects/:id/files/upload-url (presigned URL)
DELETE /api/v1/projects/:id/files/:fileId
```

### Group 8 — Templates
```
GET    /api/v1/templates
GET    /api/v1/templates/:id
POST   /api/v1/projects/:id/apply-template
```

### Group 9 — Billing
```
GET    /api/v1/billing/plans
GET    /api/v1/billing/subscription
POST   /api/v1/billing/subscribe/:planId
POST   /api/v1/billing/portal (Stripe customer portal)
GET    /api/v1/billing/transactions
GET    /api/v1/billing/transactions/:id
GET    /api/v1/billing/invoice/:transactionId

// Payment gateway specific (plugin-based)
POST   /api/v1/billing/paypal/create-order
POST   /api/v1/billing/paypal/capture-order
POST   /api/v1/billing/bank-transfer/initiate
POST   /api/v1/billing/bank-transfer/:transactionId/confirm (admin)
```

### Group 10 — Referrals
```
GET    /api/v1/referral/code
POST   /api/v1/referral/code/generate
GET    /api/v1/referral/stats
GET    /api/v1/referral/transactions
POST   /api/v1/referral/redeem/:code (on registration)
```

### Group 11 — Landing Page (Public)
```
GET    /api/v1/landing/content
```

### Group 12 — Webhooks
```
POST   /api/v1/webhooks/stripe
POST   /api/v1/webhooks/paypal
POST   /api/v1/webhooks/builder (internal: AI service → API)
```

### Group 13 — Admin: Users
```
GET    /api/v1/admin/users
GET    /api/v1/admin/users/:id
POST   /api/v1/admin/users
PUT    /api/v1/admin/users/:id
DELETE /api/v1/admin/users/:id
POST   /api/v1/admin/users/:id/suspend
POST   /api/v1/admin/users/:id/activate
POST   /api/v1/admin/users/:id/impersonate
POST   /api/v1/admin/users/:id/build-credits/adjust
```

### Group 14 — Admin: Plans
```
GET    /api/v1/admin/plans
POST   /api/v1/admin/plans
GET    /api/v1/admin/plans/:id
PUT    /api/v1/admin/plans/:id
DELETE /api/v1/admin/plans/:id
PUT    /api/v1/admin/plans/reorder
```

### Group 15 — Admin: AI Providers & Builders
```
GET    /api/v1/admin/ai-providers
POST   /api/v1/admin/ai-providers
PUT    /api/v1/admin/ai-providers/:id
DELETE /api/v1/admin/ai-providers/:id
POST   /api/v1/admin/ai-providers/:id/test

GET    /api/v1/admin/builders
POST   /api/v1/admin/builders
PUT    /api/v1/admin/builders/:id
DELETE /api/v1/admin/builders/:id
```

### Group 16 — Admin: Subscriptions & Transactions
```
GET    /api/v1/admin/subscriptions
GET    /api/v1/admin/subscriptions/:id
PUT    /api/v1/admin/subscriptions/:id (extend, cancel, activate)

GET    /api/v1/admin/transactions
GET    /api/v1/admin/transactions/:id
POST   /api/v1/admin/transactions/:id/approve (bank transfer)
POST   /api/v1/admin/transactions/:id/reject
```

### Group 17 — Admin: Plugins
```
GET    /api/v1/admin/plugins
POST   /api/v1/admin/plugins/:slug/activate
POST   /api/v1/admin/plugins/:slug/deactivate
PUT    /api/v1/admin/plugins/:slug/config
```

### Group 18 — Admin: Templates
```
GET    /api/v1/admin/templates
POST   /api/v1/admin/templates
PUT    /api/v1/admin/templates/:id
DELETE /api/v1/admin/templates/:id
```

### Group 19 — Admin: Settings
```
GET    /api/v1/admin/settings
PUT    /api/v1/admin/settings/general
PUT    /api/v1/admin/settings/email
PUT    /api/v1/admin/settings/ai
PUT    /api/v1/admin/settings/billing
PUT    /api/v1/admin/settings/auth
PUT    /api/v1/admin/settings/domains
PUT    /api/v1/admin/settings/gdpr
PUT    /api/v1/admin/settings/referral
PUT    /api/v1/admin/settings/integrations
```

### Group 20 — Admin: Analytics
```
GET    /api/v1/admin/stats/overview
GET    /api/v1/admin/stats/revenue
GET    /api/v1/admin/stats/users
GET    /api/v1/admin/stats/build-credits
GET    /api/v1/admin/cronjobs
GET    /api/v1/admin/cronjobs/:name/logs
```

### Group 21 — Admin: Languages
```
GET    /api/v1/admin/languages
POST   /api/v1/admin/languages
PUT    /api/v1/admin/languages/:code
PUT    /api/v1/admin/languages/:code/content (update translations)
```

### Group 22 — Admin: Referrals
```
GET    /api/v1/admin/referrals
GET    /api/v1/admin/referrals/stats
```

### Group 23 — Landing Page (Admin)
```
GET    /api/v1/admin/landing/sections
POST   /api/v1/admin/landing/sections
PUT    /api/v1/admin/landing/sections/:id
DELETE /api/v1/admin/landing/sections/:id
PUT    /api/v1/admin/landing/sections/reorder
PUT    /api/v1/admin/landing/content/:key
```

### Group 24 — Install Wizard
```
GET    /api/v1/install/status
POST   /api/v1/install/database
POST   /api/v1/install/admin
POST   /api/v1/install/complete
```

## 3.3 Error Code Registry
Define every error code the API can return, e.g.:
```
auth/invalid_credentials
auth/email_not_verified
auth/account_suspended
project/not_found
project/unauthorized
project/build_in_progress
credits/insufficient
credits/plan_limit_reached
billing/subscription_required
billing/payment_failed
domain/already_taken
domain/verification_failed
```

---

# DOCUMENT 4 — SOCKET.IO REAL-TIME EVENTS SPEC

## 4.1 Connection & Authentication
```typescript
// Client connects with JWT
const socket = io('http://api:4000', {
  auth: { token: jwt }
});

// Server validates JWT on connection
// Joins user to personal room: `user:${userId}`
// Joins project rooms on demand: `project:${projectId}`
```

## 4.2 Server → Client Events

⚠️ These event names and payload fields are CONFIRMED from binary string analysis.
Map directly from the binary's Pusher events to Socket.io equivalents.

```typescript
// ============================================================
// BUILDER EVENTS — confirmed event types from binary
// ============================================================

// Replaces BuilderThinkingEvent
// Binary log: iteration=%s step, AI reasoning phase
socket.to(`project:${projectId}`).emit('builder:thinking', {
  sessionId: string,
  projectId: string,
  content: string,     // thinking text shown to user
  step: number,        // iteration number (confirmed: iteration=%s=%v)
});

// Replaces BuilderMessageEvent — streaming AI text
socket.to(`project:${projectId}`).emit('builder:message', {
  sessionId: string,
  projectId: string,
  content: string,     // streaming text chunk
  role: 'assistant',
  isPartial: boolean,  // true while streaming, false on complete chunk
});

// Replaces BuilderToolCallEvent
// Confirmed fields: toolName, toolInput, toolCallId from binary tool dispatch
socket.to(`project:${projectId}`).emit('builder:tool_call', {
  sessionId: string,
  projectId: string,
  toolName: string,    // "create_file" | "edit_file" | "read_file" | "list_files" | etc.
  toolInput: object,   // the tool parameters (path, content, etc.)
  toolCallId: string,  // unique ID for matching with tool_result
});

// Replaces BuilderToolResultEvent
// Confirmed: "File edited: %s (%d replacement(s))"
// Confirmed: "Tool completed"
socket.to(`project:${projectId}`).emit('builder:tool_result', {
  sessionId: string,
  projectId: string,
  toolCallId: string,
  result: object,      // tool execution result
  isError: boolean,    // true if tool failed
  summary: string,     // e.g. "File edited: src/App.tsx (3 replacements)"
});

// Replaces BuilderActionEvent — high level progress messages
// Confirmed strings: "Adding sparkle to...", "Bringing to life", "Learning about"
socket.to(`project:${projectId}`).emit('builder:action', {
  sessionId: string,
  projectId: string,
  action: string,       // Human-readable action description
  actionType: 'info' | 'success' | 'error',
  progress: number,     // 0-100
});

// Replaces BuilderStatusEvent
// Confirmed statuses from binary: idle/building/built/published/error
socket.to(`project:${projectId}`).emit('builder:status', {
  sessionId: string,
  projectId: string,
  status: 'queued' | 'running' | 'completed' | 'failed' | 'stopped',
});

// Replaces BuilderCompleteEvent
// Confirmed log: "tool_calls=%v  prompt_tokens=%v  remaining_credits=%v"
// Confirmed log: "files_changed=%v"
socket.to(`project:${projectId}`).emit('builder:complete', {
  sessionId: string,
  projectId: string,
  creditsUsed: number,
  tokensUsed: { input: number, output: number },
  costUsd: number,
  durationMs: number,
  filesChanged: number,  // confirmed: files_changed=%v
  toolCallsCount: number, // confirmed: tool_calls=%v
});

// Replaces BuilderErrorEvent
// Confirmed: "Build failed:\n" / "npm install failed" / "npm run build failed"
socket.to(`project:${projectId}`).emit('builder:error', {
  sessionId: string,
  projectId: string,
  error: {
    code: 'BUILD_FAILED' | 'NPM_INSTALL_FAILED' | 'MAX_ITERATIONS' | 'AI_ERROR' | 'TOOL_ERROR',
    message: string,
  },
  isRecoverable: boolean, // can user retry?
});

// ============================================================
// USER EVENTS — personal room `user:${userId}`
// Replaces UserCreditsUpdatedEvent, UserNotificationEvent
// ============================================================

// Confirmed from binary: "remaining_credits" logged after each build
socket.to(`user:${userId}`).emit('user:credits_updated', {
  userId: string,
  buildCredits: number,   // new balance
  change: number,         // delta (negative = used)
  reason: string,
});

socket.to(`user:${userId}`).emit('user:notification', {
  id: string,
  type: string,
  title: string,
  body: string,
  actionUrl?: string,
  createdAt: string,
});

// Replaces ProjectStatusUpdatedEvent
socket.to(`user:${userId}`).emit('project:status_updated', {
  projectId: string,
  status: string,
  publishedUrl?: string,
});
```

## 4.3 Client → Server Events
```typescript
socket.emit('project:join', { projectId: string });   // Start receiving builder events
socket.emit('project:leave', { projectId: string });  // Stop receiving builder events
```

## 4.4 Session Reconnection Strategy
Mirror confirmed `useSessionReconnection.ts` behavior:
- Reconnect with exponential backoff on disconnect
- Rejoin all previously joined project rooms on reconnect
- Request missed events since last known event on reconnect

---

# DOCUMENT 5 — AI ORCHESTRATION SERVICE SPEC

## 5.1 What This Service IS

⚠️ CONFIRMED FROM BINARY ANALYSIS — Not guesswork.

This is our replacement for `webby-builder-linux` / `webby-builder-macos`.
The original is a compiled Go HTTP server. We rebuild it as a TypeScript/Node.js service.

It is a standalone Express HTTP service that:
- Exposes the EXACT same HTTP API as the binary (same routes, same field names)
- Receives build sessions from Laravel/Express API
- Runs multi-turn AI agent loops with tool-calling
- Manages temporary workspaces per session under `./storage/workspaces/{session_id}/`
- Emits real-time events via Socket.io (replacing the binary's Pusher calls)
- Runs `npm install` + `npm run build` to compile React sites
- Calls back the API on completion via webhook

## 5.2 Confirmed HTTP API (match these EXACTLY)

```typescript
// Express routes — match the binary's API surface exactly
// POST /build/:sessionId     — Start a new build session
// POST /chat/:sessionId      — Send chat message to running session
// GET  /files/:sessionId     — Get all workspace files
// GET  /status/:sessionId    — Get current build status
// POST /stop/:sessionId      — Stop running build
// POST /reset/:sessionId     — Reset session state
// POST /cleanup-workspaces   — Remove stale workspaces
// GET  /files-workspace/:id  — File tree view
// GET  /theme-workspace/:id  — Theme preset info
// GET  /build-workspace/:id  — Build output

// Auth header the API server sends:
// X-Server-Key: {secret}     — Server-to-server auth secret
```

## 5.3 Workspace Structure (confirmed from binary)

```
./storage/
├── workspaces/
│   └── {session_id}/           ← One dir per build session
│       ├── package.json        ← PROTECTED — AI cannot modify
│       ├── vite.config.ts      ← PROTECTED — AI cannot modify
│       ├── tsconfig.json       ← PROTECTED — AI cannot modify
│       ├── index.html          ← PROTECTED — AI cannot modify
│       ├── postcss.config.js   ← PROTECTED — AI cannot modify
│       ├── src/
│       │   ├── main.tsx        ← PROTECTED — AI cannot modify
│       │   ├── index.css       ← PROTECTED — AI cannot modify
│       │   ├── App.tsx         ← AI generates/modifies this
│       │   ├── components/     ← AI creates components here
│       │   └── pages/          ← AI creates pages here
│       ├── node_modules/       ← EXCLUDED from file scans
│       └── dist/               ← EXCLUDED — build output
└── logs/
    └── {session_id}.log        ← Per-session build logs
```

**Base template (what every workspace starts from):**
Every new project starts from a template ZIP downloaded from the API.
Template contains: `package.json` with React + Vite + Tailwind + shadcn/ui + lucide-react pre-installed.

## 5.4 Confirmed Tool Definitions (from binary string analysis)

```typescript
const TOOLS: Tool[] = [
  {
    name: "create_file",
    description: "Create a new file in the project workspace",
    parameters: {
      path: string,    // Relative path e.g. 'src/components/Hero.tsx'
      content: string  // Full file content
    }
  },
  {
    name: "edit_file",
    description: "Edit an existing file by replacing exact text",
    parameters: {
      path: string,        // File to edit
      old_content: string, // EXACT text to find (including whitespace)
      new_content: string  // Replacement text
    }
    // Confirmed error string: "File edited: %s (%d replacement(s))"
    // Confirmed error: "- %s: %d replacement(s) (not applied due to errors in other files)"
  },
  {
    name: "read_file",
    description: "Read the contents of a file",
    parameters: { path: string }
  },
  {
    name: "list_files",
    description: "List files in workspace. Auto-excludes: node_modules/, dist/, hidden files",
    parameters: { directory?: string }
    // Confirmed string: "Note: node_modules/, dist/, and hidden files (.*) are automatically excluded"
    // Confirmed string: "Automatically excluded: node_modules/, dist/, hidden files (.*)"
  },
  {
    name: "delete_file",
    description: "Delete a file. Confirmed protected files cannot be deleted.",
    parameters: { path: string }
    // Confirmed string: "// this file has been removed" / "// this file has been deleted"
  },
  {
    name: "rename_file",
    description: "Move or rename a file",
    parameters: { from: string, to: string }
  },
  {
    name: "batchEditFiles",
    description: "Edit multiple files in a single atomic operation",
    // Confirmed from: "ExecuteBatch: starting write tools execution"
    // Confirmed from: "ExecuteBatch: lock acquired, calling Execute"
    parameters: {
      edits: Array<{ path: string, old_content: string, new_content: string }>
    }
  },
  {
    name: "analyzeProject",
    description: "Analyze the project structure and list key files",
    parameters: {}
    // Returns: component list, import analysis, project structure summary
  },
  {
    name: "listComponents",
    description: "List all React components in src/components/",
    parameters: {}
    // Confirmed: "No src/components/ directory found."
    // Confirmed: "Shadcn Components: {list}"
  },
  {
    name: "fetchTemplates",
    description: "Fetch available site templates from the platform API",
    parameters: {}
    // Confirmed: "template API returned status %d: %s"
    // Confirmed: "Fetching template from Laravel"
  },
  {
    name: "validateTypeScript",
    description: "Validate TypeScript syntax using esbuild (fast, not full tsc)",
    parameters: {}
    // Confirmed: "validateTypeScript checking for node_modules"
    // Confirmed: "validateTypeScript node_modules found, running esbuild validation"
    // Confirmed: "validateTypeScript node_modules not found, skipping validation"
    // Confirmed: "validateTypeScript esbuild failed with no syntax errors, skipping"
    // Uses esbuild --loader:.tsx=tsx for fast syntax checking
    // Does NOT run full tsc typechecking — too slow
  }
];

// PROTECTED FILES — these paths are checked before every write/delete tool call
const PROTECTED_FILES = [
  'vite.config.ts', 'vite.config.js',
  'tsconfig.json',
  'package.json', 'package-lock.json',
  'index.html',
  'src/main.tsx',
  'src/index.css',
  'postcss.config.js',
  // Confirmed: "cannot modify %s: npm/yarn config files are not allowed"
  '.npmrc', '.yarnrc',
];
```

## 5.5 AI Agent Orchestration Loop (confirmed flow)

```typescript
async function runBuildSession(sessionId: string, prompt: string, config: BuildConfig) {
  const workspace = await initWorkspace(sessionId, config.templateId);
  const messages: Message[] = loadConversationHistory(sessionId);
  
  let iteration = 0;
  
  while (iteration < config.maxIterations) {
    iteration++;
    
    // Log format confirmed from binary:
    log(`iteration=${iteration} prompt_tokens=${tokens}`);
    
    // Emit thinking event (confirmed event type)
    emit('builder:thinking', { sessionId, step: iteration, content: '...' });
    
    // Call AI with tools
    const stream = await aiProvider.chat(messages, TOOLS, {
      model: config.model,
      systemPrompt: buildSystemPrompt(workspace),
    });
    
    // Process streaming response
    for await (const chunk of stream) {
      if (chunk.type === 'text') {
        emit('builder:message', { sessionId, content: chunk.text, isPartial: true });
        accumulateResponse(chunk.text);
      }
      
      if (chunk.type === 'tool_use') {
        // Emit tool call event (confirmed event type)
        emit('builder:tool_call', {
          sessionId,
          toolName: chunk.name,
          toolInput: chunk.input,
          toolCallId: chunk.id
        });
        
        // Execute tool against workspace
        const result = await executeTool(chunk.name, chunk.input, workspace);
        
        // Log: "files_changed=%v" 
        // Log: "Tool completed"
        
        // Emit tool result (confirmed event type)
        emit('builder:tool_result', {
          sessionId,
          toolCallId: chunk.id,
          result: result,
          isError: result.isError
        });
        
        messages.push({ role: 'tool', content: result });
      }
      
      if (chunk.type === 'message_stop') {
        if (chunk.stopReason === 'end_turn') {
          // AI is done — run npm build
          break;
        }
      }
    }
    
    // If AI finished with no more tool calls, break loop
    if (lastStopReason === 'end_turn' && noToolCallsThisIteration) {
      break;
    }
  }
  
  // Run npm install if needed
  if (!existsSync(join(workspace, 'node_modules'))) {
    emit('builder:action', { action: 'Installing dependencies...' });
    await runCommand('npm install', workspace);
    // Confirmed error: "npm install failed"
    // Confirmed error: "npm install failed: %s"
  }
  
  // Run npm build
  emit('builder:action', { action: 'Building project...' });
  const buildResult = await runCommand('npm run build', workspace);
  
  if (buildResult.failed) {
    // Confirmed: "npm run build failed"
    // Confirmed: "Build failed:\n"
    emit('builder:error', { sessionId, error: { code: 'BUILD_FAILED', message: buildResult.stderr } });
    callLaravelWebhook(sessionId, 'failed', buildResult.stderr);
    return;
  }
  
  // Confirmed: "Build successful! The project compiles without errors."
  // Confirmed: "Done! I've made the changes to your website."
  
  // Log: "tool_calls=%v  prompt_tokens=%v  remaining_credits=%v"
  emit('builder:complete', { sessionId, creditsUsed, tokensUsed, costUsd });
  callLaravelWebhook(sessionId, 'success');
}
```

## 5.6 Conversation History Compaction (confirmed)

```typescript
// When conversation history gets too long (near context window limit):
// Confirmed strings: "Summarizing conversation history..."
//                    "Context compacted"
//                    "Context compaction failed (%s), using truncated history"

async function compactHistory(messages: Message[]): Promise<Message[]> {
  // Call AI to summarize older messages
  // Keep last N messages intact
  // Replace older messages with a summary message
  // Store as compacted_history in DB (separate from conversation_history)
  
  // Confirmed: compact format "compact_20260112" suggests date-versioned compaction format
}
```

## 5.7 Theme Preset System (confirmed)

```typescript
// Confirmed from binary: "theme_preset" field on projects
// Confirmed: GET /theme-workspace/:id endpoint
// Confirmed: "theme-presets.ts" in Laravel config

// Theme presets define color schemes injected into Tailwind config
// The binary reads theme_preset from project config and injects
// CSS variables into the workspace before building

interface ThemePreset {
  name: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    foreground: string;
  };
  fonts: {
    heading: string;
    body: string;
  };
}
```

## 5.8 Stale Session Detection (confirmed)

```typescript
// Confirmed command: CheckStaleBuildSessions
// Confirmed string: "Agent session reused" / "Agent session created"
// A session is stale if:
//   - status is 'running' but no event emitted in last 5 minutes
//   - started more than 30 minutes ago
// Action: mark as failed, emit builder:error, clean workspace

// Confirmed string: "Stopping session"
// Confirmed string: "Session cleanup worker started"
// Confirmed string: "Workspace cleanup completed"
// Confirmed string: "sessions_removed%s=%v" (logged on cleanup)
```

---

# DOCUMENT 6 — BACKGROUND JOBS SPEC (BullMQ)

Define every scheduled/background job. For each job:

```typescript
interface JobSpec {
  name: string;
  queue: string;
  schedule?: string;    // cron expression for scheduled jobs
  triggered_by?: string; // event that triggers this job
  priority: number;     // 1 (high) to 10 (low)
  attempts: number;     // retry attempts
  backoff: { type: 'exponential' | 'fixed'; delay: number };
  timeout: number;      // ms before job times out
  handler: string;      // function that processes job
  description: string;
}
```

Jobs to define (from Commands scan):

```
checkStaleBuildSessions     — cron: every 5 min
cleanBuilderWorkspaces      — cron: every hour
manageSubscriptions         — cron: daily at 2am
processAccountDeletion      — triggered: when deletion date reached
provisionCustomDomainSsl    — cron: every 30 min (check pending SSL)
pruneAuditLogs              — cron: weekly
pruneCronLogs               — cron: weekly  
pruneDataExports            — cron: daily
purgeOldTrashedProjects     — cron: daily (purge soft-deleted > 30 days)
refreshInternalAiContent    — cron: periodically
resetBuildCredits           — cron: 1st of every month
processDataExport           — triggered: on export request
sendRenewalReminders        — cron: daily (subscriptions expiring in 7 days)
syncProjectBuildStatus      — triggered: on builder events
trackBuildCreditUsage       — triggered: on builder complete event
flushSentryReports          — cron: every 5 min
```

---

# DOCUMENT 7 — PLUGIN SYSTEM SPEC

## 7.1 Plugin Architecture

Based on scan: payment gateways are plugins with a plugin.json manifest.

```typescript
// Plugin manifest format (plugin.json)
interface PluginManifest {
  name: string;
  slug: string;           // e.g., "paypal", "bank_transfer", "stripe"
  version: string;
  type: "payment_gateway" | "feature";
  description: string;
  author: string;
  configSchema: JSONSchema; // Defines admin-configurable settings
}

// Plugin interface (all plugins implement this)
interface Plugin {
  manifest: PluginManifest;
  install(): Promise<void>;     // Run DB migrations, seed data
  uninstall(): Promise<void>;   // Cleanup
  activate(): Promise<void>;
  deactivate(): Promise<void>;
}

// Payment gateway plugin interface
interface PaymentGatewayPlugin extends Plugin {
  createCheckoutSession(plan: Plan, user: User): Promise<CheckoutSession>;
  handleWebhook(payload: object, signature: string): Promise<WebhookResult>;
  cancelSubscription(subscriptionId: string): Promise<void>;
  getPortalUrl(customerId: string): Promise<string | null>;
}
```

## 7.2 Built-in Plugins to Ship

```
Stripe Plugin (primary)
  - Stripe Checkout for new subscriptions
  - Stripe Customer Portal for management
  - Webhook: invoice.paid, payment_failed, subscription.updated/deleted
  - Config: { publishable_key, secret_key, webhook_secret }

PayPal Plugin
  - PayPal Orders API for one-time
  - PayPal Subscriptions API for recurring
  - Webhook: PAYMENT.CAPTURE.COMPLETED, BILLING.SUBSCRIPTION.CANCELLED
  - Config: { client_id, client_secret, mode: sandbox|live }

Bank Transfer Plugin
  - Manual payment flow
  - Admin reviews and approves transactions
  - Automated instructions email to user
  - Config: { bank_name, account_number, instructions_template }
```

## 7.3 Plugin Manager
```typescript
class PluginManager {
  loadPlugin(slug: string): Plugin;
  getActivePaymentGateways(): PaymentGatewayPlugin[];
  getDefaultGateway(): PaymentGatewayPlugin;
  installPlugin(slug: string): Promise<void>;
  activatePlugin(slug: string): Promise<void>;
}
```

---

# DOCUMENT 8 — FRONTEND SPEC (Next.js Components)

## 8.1 Layout Architecture

Three root layouts:
- `(marketing)` layout — public, no auth, landing page style
- `(auth)` layout — centered card layout for auth forms
- `dashboard` layout — sidebar nav + top bar
- `admin` layout — admin sidebar + admin top bar

## 8.2 Builder/Chat UI (Most Complex Component)

The chat interface is the product's core. From scan, it has:
- `useBuilderChat.ts` — main interaction hook
- `useBuilderReverb.ts` — real-time events
- `useBuildCredits.ts` — credit display
- `useChatHistory.ts` — message history
- `useChatSounds.ts` — sound notifications (from user_ai_settings)
- `useChatFileUpload.ts` — file upload in chat
- `usePreviewInspector.ts` — click-to-inspect
- `usePreviewThemeSync.ts` — theme live sync to preview

Layout (from admin-ai-builders.png and chat-interface.png screenshots):

```
┌─────────────────────────────────────────────────────────────────┐
│ TOP BAR: [Back] [Project Name] [Build Status] [Preview] [Publish]│
├────────────────────┬────────────────────────────────────────────┤
│   LEFT: CHAT PANEL │            RIGHT: PREVIEW IFRAME           │
│  ┌──────────────┐  │  ┌────────────────────────────────────┐   │
│  │ Chat History │  │  │                                    │   │
│  │              │  │  │   Live website preview             │   │
│  │ [thinking]   │  │  │   Rendered in <iframe>             │   │
│  │ [tool_call]  │  │  │   Click → PreviewInspector active  │   │
│  │ [message]    │  │  │   Theme synced in real-time        │   │
│  │ [action]     │  │  │                                    │   │
│  │              │  │  └────────────────────────────────────┘   │
│  │ ─────────    │  │   [Mobile] [Tablet] [Desktop] toggles     │
│  │ Credits: 47  │  │                                            │
│  │              │  │                                            │
│  │ [Chat Input] │  │                                            │
│  │ [Send] [📎]  │  │                                            │
│  └──────────────┘  │                                            │
│  [Settings Panel]  │                                            │
└────────────────────┴────────────────────────────────────────────┘
```

## 8.3 Chat Message Component Variants

From the event types in 0.3 scan, build these message variants:

```typescript
// Each Socket.io event type maps to a chat message component:

<ThinkingMessage step={n} content="..." />
  → Collapsible, animated, shows AI reasoning

<ToolCallMessage toolName="create_file" input={{path:"index.html"}} />
  → Shows what tool was called with syntax-highlighted params

<ToolResultMessage toolCallId="..." result="..." isError={false} />
  → Shows tool output, collapsible for long outputs

<AssistantMessage content="..." isPartial={true} />
  → Streaming text with blinking cursor

<ActionMessage action="Creating landing page..." progress={45} />
  → Progress bar component

<ErrorMessage error={{code, message}} isRecoverable={true} />
  → Red alert with retry option

<SystemMessage content="Build started..." />
  → Gray system message

<UserMessage content="..." attachments={[]} />
  → User's own messages
```

## 8.4 Admin Panel Pages

From admin screenshot filenames, build these pages:

```
/admin
  → Overview: stats cards (users, revenue, builds today, credits used)
     + recent signups table + revenue chart

/admin/users
  → DataTable: avatar, name, email, plan, status, credits, created_at
  → Row actions: edit, suspend, delete, impersonate, adjust credits

/admin/plans
  → Plan cards with edit form
  → Drag to reorder
  → Feature toggle list per plan
  → Plan-template assignment

/admin/ai-builders
  → Builder configurations (name, model, max_iterations, system prompt)
  → Create/edit/delete builders

/admin/ai-providers
  → AI provider cards (OpenAI, Anthropic, etc.)
  → Per-provider: API key (masked), model list with pricing, active/inactive
  → Test connection button

/admin/subscriptions
  → DataTable: user, plan, status, gateway, amount, period, actions
  → Bulk actions: extend, cancel

/admin/transactions
  → DataTable: user, amount, gateway, status, date
  → Bank transfer approval flow (pending → approve/reject)

/admin/plugins
  → Plugin cards: name, type, version, status
  → Activate/deactivate toggle
  → Config modal per plugin

/admin/templates
  → Template grid with preview thumbnails
  → Create/edit/delete
  → Plan assignment

/admin/languages
  → Language table with enable/disable
  → Per-language: translation editor (key-value pairs)

/admin/referrals
  → Stats: total referrals, credits awarded, conversion rate
  → Referral list table

/admin/cronjobs
  → Cron job list with last run, next run, status
  → View logs per job

/admin/settings
  → Tabbed settings panel:
  →   General (site name, logo, favicon)
  →   Email (SMTP config)
  →   AI (default provider, credit reset day)
  →   Billing (trial days, grace period)
  →   Auth (registration open/closed, social login)
  →   Domains (primary domain, SSL)
  →   GDPR (cookie consent, data retention)
  →   Referral (enable/disable, credits per referral)
  →   Integrations (reCAPTCHA, Google Analytics, Sentry)
```

## 8.5 State Management

```typescript
// Use Zustand for global state

// Builder store
interface BuilderStore {
  sessionId: string | null;
  status: BuildStatus;
  messages: ChatMessage[];
  isStreaming: boolean;
  creditsUsed: number;
  actions: {
    addMessage: (msg: ChatMessage) => void;
    updateStreamingMessage: (chunk: string) => void;
    setStatus: (status: BuildStatus) => void;
    clearHistory: () => void;
  };
}

// Use TanStack Query for all server state
// (projects, billing, templates, admin data)
```

---

# DOCUMENT 9 — PHASE 1 IMPLEMENTATION PLAN

Phase 1 goal: Ship a working product with COMPLETE feature parity with Webby.
Every feature found in the scan must be implemented before this phase ends.
Target: 10–12 weeks (solo developer, part-time allowed but consistent)

## Sprint-by-Sprint Breakdown

### Sprint 1 (Week 1–2): Foundation & Infrastructure
```
✅ Monorepo setup with Turborepo
✅ Next.js 15 app scaffold with App Router
✅ Express API server scaffold
✅ AI Service scaffold
✅ PostgreSQL + Prisma schema (complete from Document 2)
✅ Redis setup
✅ BullMQ setup
✅ Docker Compose for local dev
✅ Environment variable management (.env.example complete)
✅ TypeScript strict mode everywhere
✅ ESLint + Prettier config
✅ CI/CD pipeline (GitHub Actions basics)
✅ NextAuth.js v5 setup (email/password)

Deliverable: `docker compose up` runs all services with auth working
```

### Sprint 2 (Week 3–4): Auth, Users & Admin Core
```
✅ Register, Login, Logout, Password Reset, Email Verification
✅ Social login (Google)
✅ User profile page (edit name, email, avatar, password)
✅ Admin panel layout + navigation
✅ Admin: Overview page with stats
✅ Admin: Users list + CRUD + suspend/activate
✅ Admin: Impersonation
✅ User AI settings (per-user API keys)
✅ Admin: System settings (all tabs)
✅ Installer wizard (first-run setup)

Deliverable: Complete auth flow + admin can manage users
```

### Sprint 3 (Week 5–6): Plans, Billing & Subscriptions
```
✅ Admin: Plans CRUD with all limit fields
✅ Admin: Plugin system activation (Stripe, PayPal, Bank Transfer)
✅ Stripe plugin: checkout + webhooks + customer portal
✅ PayPal plugin: orders + subscriptions + webhooks
✅ Bank transfer plugin: initiate + admin approval flow
✅ Billing page for users (current plan, transactions, upgrade)
✅ Subscription management (upgrade, downgrade, cancel)
✅ Invoice generation + download
✅ Admin: Subscriptions + Transactions management
✅ Plan enforcement middleware (project limits, credit limits)
✅ Build credit system (allocation, deduction, reset cron)
✅ Admin: Manually adjust credits

Deliverable: Complete billing flow with all 3 payment gateways
```

### Sprint 4 (Week 7–8): Projects & Builder Core
```
✅ Project CRUD (create, list, edit, delete, restore)
✅ Project from template (apply template structure)
✅ File manager (upload, list, delete — S3/R2)
✅ Firebase integration (project firebase config)
✅ Socket.io server setup (all event types)
✅ AI Orchestration Service (complete)
  ✅ All AI provider adapters (OpenAI, Anthropic, DeepSeek, Grok, ZhipuAI)
  ✅ Tool definitions (create_file, edit_file, read_file, list_files, delete_file)
  ✅ Workspace management
  ✅ Max iterations guard
  ✅ Stale session detection
✅ Chat UI (complete)
  ✅ All message type components
  ✅ Real-time Socket.io integration
  ✅ Credit display and deduction
  ✅ Chat history and compaction
  ✅ File upload in chat
  ✅ Sound settings
✅ Builder admin (AI providers, builder configs)

Deliverable: Core AI chat + builder working end-to-end
```

### Sprint 5 (Week 9–10): Preview, Publishing & Domains
```
✅ Preview iframe component
✅ Preview inspector (click to inspect elements)
✅ Preview theme sync
✅ Thumbnail capture
✅ Project publishing (subdomain assignment)
✅ Subdomain routing (Next.js middleware)
✅ Custom domain management UI
✅ DNS verification cron job
✅ SSL provisioning cron job
✅ Nginx config generation for custom domains
✅ Published project renderer (public-facing pages)

Deliverable: Projects can be published and accessed at real URLs
```

### Sprint 6 (Week 11–12): Polish, GDPR, Referrals & Landing
```
✅ Referral system (codes, tracking, credit transactions)
✅ All 14 email notification types (using React Email)
✅ In-app notifications (Socket.io + database)
✅ GDPR: consent management, data export, account deletion
✅ Audit logging
✅ Multi-language support (all 10 languages from webby)
✅ Locale switcher
✅ Editable landing page builder (admin)
✅ Dark/light theme toggle
✅ Admin: Cron logs, Templates, Languages
✅ Admin: Referral management
✅ Error handling + Sentry integration
✅ Performance audit
✅ Security hardening (OWASP checklist)

Deliverable: Production-ready release, feature-complete with Webby
```

## Acceptance Criteria for Phase 1 Complete

Every item below must work before Phase 1 is declared done:

```
Auth:
  [ ] User can register, receive verification email, verify, and log in
  [ ] Social login with Google works
  [ ] Password reset flow works
  [ ] Admin can impersonate any user

Billing:
  [ ] User can subscribe via Stripe and get access to plan features
  [ ] User can subscribe via PayPal
  [ ] Admin can manually approve bank transfer payment
  [ ] Stripe webhooks process correctly (test mode verified)
  [ ] User can access billing portal to manage subscription
  [ ] Invoice PDF is generated and downloadable

Builder:
  [ ] User can create a project from scratch with a prompt
  [ ] User can create a project from a template
  [ ] AI chat works with streaming — all event types display correctly
  [ ] Thinking, tool calls, tool results, actions all visible in chat
  [ ] User can use own OpenAI/Anthropic API key (bypasses platform credits)
  [ ] Build credits deducted correctly per build
  [ ] Admin can set max_iterations per builder config
  [ ] Stale sessions auto-detected and cleaned up

Preview:
  [ ] Built website visible in iframe preview
  [ ] Mobile/tablet/desktop viewport toggles work
  [ ] Click-to-inspect highlights elements
  [ ] Theme sync updates preview in real-time

Publishing:
  [ ] Project can be published to subdomain
  [ ] Published site is publicly accessible
  [ ] Custom domain can be added, verified via DNS check
  [ ] SSL provisioned for custom domain

Admin:
  [ ] All stats accurate on overview dashboard
  [ ] All CRUD operations work for users, plans, providers, builders, templates
  [ ] Plugin activation/deactivation works
  [ ] All settings tabs save and apply correctly
  [ ] Cron job logs visible and accurate

GDPR:
  [ ] User can request data export and download it
  [ ] User can schedule account deletion (with 7-day grace period)
  [ ] Cookie consent banner appears and saves preference
  [ ] Audit log records all critical actions

Performance:
  [ ] Chat messages appear within 500ms of server sending
  [ ] Project list loads in < 1 second
  [ ] Published sites score > 80 on Lighthouse performance
```

---

# DOCUMENT 10 — DEPLOYMENT & DEVOPS SPEC

## 10.1 Local Development

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16
    ports: ["5432:5432"]
    environment:
      POSTGRES_DB: webswiftai_dev
      POSTGRES_USER: webswiftai
      POSTGRES_PASSWORD: localpassword
    volumes: ["postgres_data:/var/lib/postgresql/data"]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
    command: redis-server --appendonly yes

  web:
    build: apps/web
    ports: ["3000:3000"]
    environment:
      NEXT_PUBLIC_API_URL: http://api:4000
      NEXTAUTH_URL: http://localhost:3000
    depends_on: [api]
    volumes: ["./apps/web:/app"]

  api:
    build: apps/api
    ports: ["4000:4000"]
    environment:
      DATABASE_URL: postgresql://webswiftai:localpassword@postgres:5432/webswiftai_dev
      REDIS_URL: redis://redis:6379
    depends_on: [postgres, redis]
    volumes: ["./apps/api:/app"]

  ai-service:
    build: packages/ai-service
    ports: ["4001:4001"]
    environment:
      API_INTERNAL_URL: http://api:4000
      REDIS_URL: redis://redis:6379
    depends_on: [redis, api]
    volumes: ["./packages/ai-service:/app", "/tmp/workspaces:/tmp/workspaces"]
```

## 10.2 Production Infrastructure (Recommended)

Primary recommendation: Railway.app or Render.com (simpler for solo dev)
Alternative: AWS (EC2 + RDS + ElastiCache) if scale requires it

Services to deploy:
- Next.js app → Vercel or Railway
- Express API → Railway or Render
- AI Service → Railway (needs persistent tmp storage)
- PostgreSQL → Railway managed DB or Supabase
- Redis → Railway managed Redis or Upstash
- File Storage → Cloudflare R2 (cheaper than S3)
- Email → Resend.com (better deliverability than raw SMTP)

## 10.3 Production Environment Variables

Complete `.env.example` with every variable:

```bash
# ═══ DATABASE ═══════════════════════════════════════
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."  # For migrations (no pgBouncer)

# ═══ REDIS ══════════════════════════════════════════
REDIS_URL="redis://..."

# ═══ NEXTAUTH ════════════════════════════════════════
NEXTAUTH_URL="https://yourplatform.com"
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"

# ═══ INTERNAL API ════════════════════════════════════
API_URL="https://api.yourplatform.com"
API_INTERNAL_SECRET="for-service-to-service-auth"

# ═══ STORAGE (Cloudflare R2) ═════════════════════════
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME=""
R2_PUBLIC_URL=""

# ═══ EMAIL ═══════════════════════════════════════════
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASS=""
FROM_EMAIL="noreply@yourplatform.com"
FROM_NAME="Your Platform"

# ═══ AI PROVIDERS (Server-side — admin sets in DB too) ═
OPENAI_API_KEY=""    # Optional fallback
ANTHROPIC_API_KEY="" # Optional fallback

# ═══ PAYMENT GATEWAYS ════════════════════════════════
STRIPE_PUBLISHABLE_KEY=""
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""

PAYPAL_CLIENT_ID=""
PAYPAL_CLIENT_SECRET=""
PAYPAL_MODE="sandbox"  # or "live"

# ═══ AUTH PROVIDERS ══════════════════════════════════
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# ═══ MONITORING ══════════════════════════════════════
SENTRY_DSN=""
SENTRY_ENVIRONMENT="production"

# ═══ RECAPTCHA ═══════════════════════════════════════
RECAPTCHA_SITE_KEY=""
RECAPTCHA_SECRET_KEY=""

# ═══ PLATFORM ════════════════════════════════════════
APP_NAME="WebSwiftAI"
APP_URL="https://yourplatform.com"
APP_ENV="production"  # or "development"
```

---

# FINAL INSTRUCTIONS FOR KIRO

## ⚠️ CONFIRMED BINARY FACTS — Use These, Do NOT Re-derive From PHP

Before scanning the Laravel code, internalize these CONFIRMED facts from direct
binary string analysis of `webby-builder-macos`. These are ground truth.

```
1. GENERATED WEBSITES ARE REACT APPS — NOT plain HTML.
   Stack: React + TypeScript + Vite + Tailwind CSS + shadcn/ui + lucide-react
   Every workspace starts from a base template ZIP with this stack pre-installed.

2. BUILDER HTTP API runs on port 8080 with these EXACT routes:
   POST /build/:session_id        ← Start AI build
   POST /chat/:session_id         ← Follow-up chat message
   GET  /files/:session_id        ← Get all workspace files
   GET  /status/:session_id       ← Build status
   POST /stop/:session_id         ← Stop build
   POST /reset/:session_id        ← Reset session
   POST /cleanup-workspaces       ← Clean stale workspaces
   GET  /files-workspace/:id      ← File tree
   GET  /theme-workspace/:id      ← Theme info
   GET  /build-workspace/:id      ← Build output

3. AUTH BETWEEN LARAVEL AND BUILDER: X-Server-Key header (secret)
   Build status returned via: X-Build-Status header

4. CONFIRMED AI TOOLS (exact names from binary):
   create_file, edit_file, read_file, list_files, delete_file,
   rename_file, batchEditFiles, analyzeProject, listComponents,
   fetchTemplates, validateTypeScript

5. PROTECTED FILES (AI blocked from modifying — enforced by tool layer):
   vite.config.ts, vite.config.js, tsconfig.json, package.json,
   package-lock.json, index.html, src/main.tsx, src/index.css,
   postcss.config.js, .npmrc, .yarnrc

6. AUTO-EXCLUDED from file listing:
   node_modules/    dist/    .* (all hidden files)

7. REAL-TIME: Binary calls Pusher DIRECTLY (not via Laravel).
   In our rebuild: replace Pusher with Socket.io in our ai-service.

8. CONVERSATION COMPACTION is built-in:
   "Summarizing conversation history..." / "Context compacted"
   Stored as compacted_history (separate from conversation_history) in DB.

9. BUILD PIPELINE (in order):
   a. AI agent loop (up to max_iterations)
   b. npm install (if node_modules missing)
   c. npm run build (Vite build → dist/)
   d. HTTP webhook callback to Laravel on success/failure

10. TypeScript validation uses ESBUILD (fast syntax check) — NOT full tsc.
    Skips entirely if node_modules not found.

11. WORKSPACE PATH: ./storage/workspaces/{session_id}/
    LOG PATH:       ./storage/logs/{session_id}.log

12. CONFIRMED LOG FORMAT (from binary):
    iteration={n}   prompt_tokens={n}   files_changed={n}
    tool_calls={n}  remaining_credits={n}   sessions_removed={n}

13. CONFIRMED AI PROVIDERS AND MODEL NAMES (from binary strings):
    OpenAI:    gpt-4o, gpt-4o-mini, gpt-4.1, gpt-4.1-mini, gpt-4.1-nano, gpt-4.5-preview
    Anthropic: claude-opus-4-5, claude-haiku-4-5, claude-sonnet-4-5, claude-opus-4-0
    DeepSeek:  deepseek-chat  (base URL: https://api.deepseek.com)
    Grok:      grok-2         (base URL: https://api.x.ai/v1)
    ZhipuAI:   glm-4

14. THE BINARY IS NOT THE MYSTERY ANYMORE. We write our own version.
    The ai-service package is the MOST IMPORTANT package in the repo.
```

## What to do with these documents

1. **Read this entire prompt top to bottom before starting** — binary facts above are
   ground truth. Laravel code fills in the billing/auth/subscription details.

2. **Produce the Intelligence Report first** (Phase 0 output) — your source of truth.
   Every spec decision must reference something found in the Laravel scan OR the binary
   facts above.

3. **Flag deviations** — if something in Webby's design is confusing or seems wrong,
   flag it with `⚠️` and propose what we should do instead.

4. **Be opinionated** — don't say "you could use X or Y". Pick one and explain why.
   We are a solo developer optimizing for speed and maintainability.

5. **Code examples in every spec** — not pseudocode. Real TypeScript. Especially for:
   - The AI agent orchestration loop (Document 5 is the MOST CRITICAL document)
   - Protected files enforcement in tool implementations
   - Workspace initialization from template ZIP
   - Prisma schema definitions
   - Socket.io event handlers
   - API route handlers
   - BullMQ job handlers
   - Plugin interface implementations

6. **The golden rule** — every spec document must be so detailed that a developer who has
   never seen Webby could implement it perfectly.

7. **Language files are your feature checklist** — every key in `lang/en/*.json` represents
   a UI feature. Read them all. If a string exists, that feature must be in the spec.

8. **The ai-service IS the product** — the Express API, Next.js frontend, billing, and
   database are support systems. The `packages/ai-service/` package is what makes this
   product worth buying. Give it 40% of your total spec depth.

9. **Think about what KIRO itself needs** — you will be implementing this. Flag any ambiguity
   that would block implementation. Add `[IMPLEMENTATION NOTE]` comments throughout the spec
   with practical guidance for the developer.

## Document Size Expectations

```
Intelligence Report:                  ~3,000 words
Document 1: Architecture & Folders    ~2,000 words
Document 2: Database Schema           ~3,000 words + full Prisma schema
Document 3: API Specification         ~5,000 words
Document 4: Socket.io Events          ~1,500 words
Document 5: AI Orchestration          ~4,000 words  ← most critical, most detail
Document 6: Background Jobs           ~1,000 words
Document 7: Plugin System             ~1,500 words
Document 8: Frontend Spec             ~3,000 words
Document 9: Phase 1 Plan              ~2,000 words
Document 10: Deployment & DevOps      ~1,500 words

TOTAL:                                ~28,500 words
```

Start with the Intelligence Report. Then produce Documents 1–10 in order.
Mark each document complete with a one-line summary of what was covered.
