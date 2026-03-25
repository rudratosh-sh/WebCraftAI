# INTELLIGENCE REPORT — WebSwiftAI Website Builder
## Source: webby-104 (Webby v1.x, CodeCanyon)
## Scan Date: March 2026

---

## A. Complete Database Schema

### users
- id (bigint PK), name, email (unique), email_verified_at, password, remember_token
- avatar (string nullable), role (enum: admin|user), status (enum: active|suspended|banned)
- locale (string nullable), plan_id (FK→plans nullable)
- build_credits (bigint default 0), credits_reset_at (timestamp nullable)
- referral_credit_balance (decimal 10,2 default 0)
- referred_by_user_id (FK→users nullable), referral_code_id_used (FK→referral_codes nullable)
- timestamps

### password_reset_tokens
- email (PK), token, created_at

### sessions
- id (PK), user_id (nullable index), ip_address, user_agent, payload, last_activity (index)

### projects (UUID PK — converted from bigint in migration 2026_01_22)
- id (uuid PK), user_id (FK→users cascade), template_id (FK→templates nullable)
- name, description (text nullable), initial_prompt (text nullable)
- thumbnail (string nullable), is_public (bool default false), is_starred (bool default false)
- last_viewed_at (timestamp nullable)
- builder_id (FK→builders nullable), build_session_id (string nullable)
- build_status (string nullable), build_path (string nullable)
- build_started_at, build_completed_at (timestamps nullable)
- conversation_history (json nullable), compacted_history (json nullable)
- estimated_tokens (int default 0)
- subdomain (string 63 unique nullable, index), published_title, published_description (150)
- published_visibility (string 10 default 'public'), share_image (string nullable)
- published_at (timestamp nullable, index), custom_instructions (string 500 nullable)
- custom_domain (string 255 unique nullable, index), custom_domain_verified (bool default false)
- custom_domain_ssl_status (string 20 nullable), custom_domain_verified_at (timestamp nullable)
- firebase_config (encrypted:array nullable), uses_system_firebase (bool default true)
- firebase_admin_service_account (encrypted:array nullable)
- storage_used_bytes (bigint unsigned default 0)
- theme_preset (string nullable), api_token (string nullable)
- soft_deletes (deleted_at), timestamps

### builders
- id (bigint PK), name, url, port (int default 8080), server_key (unique)
- status (enum: active|inactive default active), max_iterations (smallint default 20)
- last_triggered_at (timestamp nullable), timestamps
- NOTE: "builder" = a registered Go binary server instance. Admin registers the URL+port+key.
  Multiple builders can be registered for load distribution. Plans point to a specific builder.

### plans
- id, name, slug (unique), description (text nullable), price (decimal 10,2 default 0)
- billing_period (string default 'monthly') — values: monthly, yearly, lifetime
- features (json nullable) — display-only marketing features array
- is_active (bool default true), is_popular (bool), sort_order (int default 0)
- ai_provider_id (FK→ai_providers nullable), fallback_ai_provider_ids (json nullable)
- builder_id (FK→builders nullable)
- monthly_build_credits (bigint default 0) — -1 = unlimited
- allow_user_ai_api_key (bool default false)
- max_projects (int nullable) — null = unlimited
- enable_subdomains (bool default false), max_subdomains_per_user (int nullable)
- allow_private_visibility (bool default false)
- enable_custom_domains (bool default false), max_custom_domains_per_user (int nullable)
- enable_firebase (bool default false), allow_user_firebase_config (bool default false)
- enable_file_storage (bool default false), max_storage_mb (bigint unsigned nullable)
- max_file_size_mb (int unsigned default 10), allowed_file_types (json nullable)
- timestamps

### subscriptions
- id, user_id (FK→users cascade), plan_id (FK→plans cascade)
- status (string default 'pending') — active|pending|expired|cancelled
- amount (decimal 10,2), payment_method (string nullable) — paypal|bank_transfer|manual|stripe
- external_subscription_id (string nullable, index), billing_info (json nullable)
- approved_by (FK→users nullable), approved_at (timestamp nullable)
- admin_notes (text nullable), payment_proof (string nullable)
- starts_at, renewal_at (index), ends_at, cancelled_at (timestamps nullable)
- metadata (json nullable), timestamps
- indexes: [user_id, status], status, renewal_at, external_subscription_id

### transactions
- id, transaction_id (unique), external_transaction_id (nullable, index)
- user_id (FK→users cascade), subscription_id (FK→subscriptions nullable set null)
- amount (decimal 10,2), currency (3 default 'USD')
- status (string default 'pending') — completed|pending|failed|refunded
- type (string) — subscription_new|subscription_renewal|refund|adjustment
- payment_method (string), transaction_date (timestamp, index)
- metadata (json nullable), processed_by (FK→users nullable), notes (text nullable)
- timestamps, indexes: [user_id, status], status, type, external_transaction_id, transaction_date

### plugins
- id, name, slug (unique, index), type (string), class (string), version
- status (enum: active|inactive default inactive)
- config (text nullable — encrypted JSON for sensitive data), metadata (json nullable)
- installed_at (timestamp), timestamps
- indexes: slug, [type, status]

### system_settings
- id, key (unique), value (text nullable)
- type (enum: string|integer|boolean|json|encrypted_json default string)
- group (string, index), timestamps

### ai_providers
- id, name, type (string 50, index) — openai|anthropic|grok|deepseek|zhipu
- credentials (encrypted:array nullable) — {api_key: '...'}
- config (json nullable) — {base_url, default_model, max_tokens, summarizer_max_tokens}
- available_models (json nullable) — ['gpt-4.1', ...]
- model_pricing (json nullable) — custom per-model pricing overrides
- status (enum: active|inactive default active, index)
- is_default (bool default false, index), last_used_at (timestamp nullable)
- total_requests (uint default 0), timestamps

### user_ai_settings
- id, user_id (FK→users cascade, unique)
- preferred_provider (string default 'system'), preferred_model (string nullable)
- openai_api_key (encrypted nullable), anthropic_api_key (encrypted nullable)
- grok_api_key (encrypted nullable), deepseek_api_key (encrypted nullable)
- zhipu_api_key (encrypted nullable)
- sounds_enabled (bool), sound_style (string) — minimal|playful|retro|sci-fi
- sound_volume (int), timestamps

### build_credit_usage
- id, user_id (FK→users cascade), project_id (uuid FK→projects nullable)
- ai_provider_id (FK→ai_providers nullable), model (string)
- prompt_tokens (int default 0), completion_tokens (int default 0), total_tokens (int default 0)
- estimated_cost (decimal 10,6 default 0), action (string nullable)
- used_own_api_key (bool default false), builder_event_id (string nullable)
- timestamps, index: [user_id, created_at]

### referral_codes
- id, user_id (FK→users cascade), code (string 20 unique), slug (string 50 nullable unique)
- is_active (bool default true), total_clicks (uint default 0), total_signups (uint default 0)
- total_conversions (uint default 0), total_earnings (decimal 12,2 default 0)
- timestamps, index: [user_id, is_active]

### referrals
- id, referrer_id (FK→users cascade), referee_id (FK→users cascade, unique)
- referral_code_id (FK→referral_codes cascade)
- status (enum: pending|converted|credited|invalid default pending)
- ip_address (string 45 nullable), user_agent (string nullable)
- converted_at, credited_at (timestamps nullable)
- transaction_id (FK→transactions nullable), commission_amount (decimal 10,2 nullable)
- timestamps, indexes: [referrer_id, status], [status, created_at]

### referral_credit_transactions
- id, user_id (FK→users cascade), referral_id (FK→referrals nullable)
- amount (decimal 10,2), balance_after (decimal 10,2)
- type (enum: signup_bonus|purchase_commission|billing_redemption|build_credit_conversion|admin_adjustment|refund_clawback)
- description (string nullable), metadata (json nullable)
- timestamps, indexes: [user_id, created_at], type

### user_notifications
- id, user_id (FK→users cascade), type (string), title (string), message (text)
- data (json nullable), action_url (string nullable), read_at (timestamp nullable)
- timestamps, indexes: [user_id, read_at], [user_id, created_at]

### user_consents
- id, user_id (FK→users cascade), type (string), consented (bool), consented_at (timestamp nullable)
- ip_address (string nullable), timestamps

### data_export_requests
- id, user_id (FK→users cascade), status (string), download_url (string nullable)
- expires_at (timestamp nullable), timestamps

### account_deletion_requests
- id, user_id (FK→users cascade), scheduled_deletion_at (timestamp)
- cancellation_token (string nullable), cancelled_at (timestamp nullable), timestamps

### audit_logs
- id, user_id (FK→users nullable), event (string), auditable_type, auditable_id
- old_values (json nullable), new_values (json nullable)
- url (string nullable), ip_address (string nullable), user_agent (string nullable)
- timestamps

### cron_logs
- id, name (string), class (string), triggered_by (string default 'cron')
- status (enum: running|success|failed), message (text nullable), error (text nullable)
- started_at, finished_at (timestamps nullable), timestamps

### languages
- id, name, code (unique), native_name, flag (string nullable)
- is_active (bool default true), is_rtl (bool default false), is_default (bool default false)
- timestamps

### templates
- id, name, slug (unique), description (text nullable), preview_image (string nullable)
- keywords (json nullable), is_system (bool default false), is_active (bool default true)
- sort_order (int default 0), structure (json nullable), timestamps

### plan_template (junction)
- plan_id (FK→plans cascade), template_id (FK→templates cascade)
- primary key: [plan_id, template_id]

### project_files
- id, project_id (uuid FK→projects cascade), filename, original_filename
- path, mime_type, size (bigint unsigned), source (string default 'dashboard') — dashboard|app
- checksum (string nullable), timestamps, index: [project_id, path]

### project_shares
- id, project_id (uuid FK→projects cascade), user_id (FK→users cascade)
- permission (enum: view|edit|admin default view), timestamps
- unique: [project_id, user_id]

### landing_sections
- id, type (string 50 unique), sort_order (uint default 0)
- is_enabled (bool default true), settings (json nullable), timestamps

### landing_contents
- id, section_id (FK→landing_sections cascade), locale (string 10), field (string 100)
- value (text nullable), timestamps
- unique: [section_id, locale, field], index: [section_id, locale]

### landing_items
- id, section_id (FK→landing_sections cascade), locale (string 10)
- item_key (char 36 — UUID format), sort_order (uint default 0)
- is_enabled (bool default true), data (json), timestamps
- unique: [section_id, locale, item_key], index: [section_id, locale]

### sentry_pending_reports
- id, payload (json), created_at

### cache, jobs, job_batches, failed_jobs (Laravel standard tables)

---

## B. Complete API Surface

### Internal API (api.php — server-to-server, X-Server-Key auth)
- POST /api/builder/webhook → BuilderWebhookController@handle [verify.server.key]
- GET  /api/templates → TemplateApiController@index [verify.server.key]
- GET  /api/templates/{id} → TemplateApiController@show [verify.server.key]
- GET  /api/templates/{id}/download → TemplateApiController@download [verify.server.key]
- GET  /api/builder/projects/{project}/firestore/collections → BuilderFirestoreController@collections [verify.server.key]
- GET  /api/files/{projectId}/{filename} → ProjectFileController@publicServe [public]
- POST /api/app/{projectId}/files → ProjectFileController@appUpload [verify.project.token]
- GET  /api/app/{projectId}/files/{path} → ProjectFileController@appServe [verify.project.token]
- GET  /api/app/{projectId}/files → ProjectFileController@appIndex [verify.project.token]
- DELETE /api/app/{projectId}/files/{fileId} → ProjectFileController@appDestroy [verify.project.token]

### Web Routes (web.php — Inertia/SSR, session auth)
Auth routes (from auth.php):
- GET/POST /login, /register, /forgot-password, /reset-password
- GET /email/verify, POST /email/verification-notification
- POST /logout

Main app routes (auth middleware):
- GET / → Landing page (Inertia)
- GET /create → CreateController@index
- GET /projects → ProjectController@index
- POST /projects → ProjectController@store
- GET /projects/{project} → ProjectController@show
- PUT /projects/{project} → ProjectController@update
- DELETE /projects/{project} → ProjectController@destroy
- POST /projects/{project}/restore → ProjectController@restore
- GET /chat/{project} → ChatController@show
- POST /chat/send → ChatController@send
- GET /chat/{project}/suggestions → ChatController@suggestions

Builder proxy routes:
- POST /builder/projects/{project}/start → BuilderProxyController@startBuild
- GET  /builder/projects/{project}/status → BuilderProxyController@getStatus
- POST /builder/projects/{project}/chat → BuilderProxyController@chat (follow-up message)
- POST /builder/projects/{project}/cancel → BuilderProxyController@cancel
- POST /builder/projects/{project}/build → BuilderProxyController@triggerBuild
- GET  /builder/projects/{project}/files → BuilderProxyController@getFiles
- GET  /builder/projects/{project}/file → BuilderProxyController@getFile
- PUT  /builder/projects/{project}/file → BuilderProxyController@updateFile
- GET  /builder/projects/{project}/suggestions → BuilderProxyController@getSuggestions
- GET  /builder/projects/{project}/health → BuilderProxyController@checkBuilderHealth
- GET  /builder/builders → BuilderProxyController@getAvailableBuilders

Publishing routes:
- POST /projects/{project}/publish → ProjectPublishController@publish
- POST /projects/{project}/unpublish → ProjectPublishController@unpublish
- GET  /projects/{project}/publish/status → ProjectPublishController@status
- PUT  /projects/{project}/subdomain → ProjectPublishController@updateSubdomain

Custom domain routes:
- GET/POST/DELETE /projects/{project}/domain → ProjectCustomDomainController
- POST /projects/{project}/domain/verify → ProjectCustomDomainController@verify

File manager routes:
- GET/POST/DELETE /projects/{project}/files → ProjectFileController

Firebase routes:
- GET/PUT /projects/{project}/firebase → ProjectFirebaseController

Profile routes:
- GET/PUT /profile → ProfileController
- PUT /profile/password → ProfileController@updatePassword
- GET/PUT /profile/ai-settings → ProfileController (AI keys)

Billing routes:
- GET /billing → BillingController@index
- GET /billing/plans → BillingController@plans
- POST /billing/subscribe/{plan} → PaymentGatewayController@subscribe
- POST /billing/cancel → BillingController@cancel
- GET /billing/transactions → BillingController@transactions
- GET /billing/invoice/{transaction} → InvoiceService

Referral routes:
- GET /referral → ReferralController@index
- POST /referral/generate → ReferralController@generate
- GET /r/{code} → ReferralTrackingController@track (public)

Admin routes (admin middleware):
- GET /admin → AdminController@index
- GET/POST/PUT/DELETE /admin/users → AdminUserController
- GET/POST/PUT/DELETE /admin/plans → AdminPlanController
- GET/POST/PUT/DELETE /admin/ai-providers → AiProviderController
- GET/POST/PUT/DELETE /admin/builders → BuilderController
- GET/POST/PUT/DELETE /admin/subscriptions → AdminSubscriptionController
- GET/POST/PUT/DELETE /admin/transactions → AdminTransactionController
- GET/POST/PUT/DELETE /admin/plugins → PluginController
- GET/POST/PUT/DELETE /admin/templates → AdminTemplateController
- GET/POST/PUT/DELETE /admin/languages → AdminLanguageController
- GET/POST/PUT/DELETE /admin/referrals → AdminReferralController
- GET /admin/cronjobs → AdminCronjobController
- GET/PUT /admin/settings → SettingsController (all groups)
- POST /admin/users/{user}/impersonate → ImpersonateController

Preview/Published routes:
- GET /preview/{project} → PreviewController@show (local preview)
- GET /p/{subdomain}/{path?} → PublishedProjectController@show (published sites)
- GET /app/{project}/{path?} → AppPreviewController@show (app preview with inspector)

Install/Upgrade:
- GET/POST /install/* → InstallController
- GET/POST /upgrade/* → UpgradeController

GDPR routes:
- POST /account/delete → AccountDeletionController@request
- POST /account/delete/cancel → AccountDeletionController@cancel
- POST /data-export → DataExportController@request
- GET /cookie-consent → CookieConsentController

Notification routes:
- GET /notifications → NotificationController@index
- POST /notifications/{id}/read → NotificationController@markRead
- POST /notifications/read-all → NotificationController@markAllRead

Build credits:
- GET /build-credits → BuildCreditController@index
- GET /build-credits/usage → BuildCreditController@usage

Database (Firebase):
- GET /database/{project} → DatabaseController@index

---

## C. Real-time Event Protocol

WebSocket channel: `session.{sessionId}` (public channel — session IDs are UUIDs, unguessable)
User channel: `App.Models.User.{id}` (private, auth required)

The Go builder sends events directly to Pusher (or Reverb) using pusher-http-go.
Laravel's BuilderWebhookController ALSO receives these events via HTTP webhook and re-broadcasts
them via Laravel Echo for the Reverb path. Both paths are supported.

### Builder Events (channel: session.{sessionId})

**status** — build lifecycle state changes
```json
{ "status": "pending|running|completed|failed|cancelled|compacting|compaction_warning", "message": "string" }
```

**thinking** — AI internal reasoning (shown collapsed in UI)
```json
{ "content": "string (truncated to 8000 chars)", "iteration": 1 }
```

**reasoning** — extended thinking (same shape as thinking, separate event type)
```json
{ "content": "string", "iteration": 1 }
```

**action** — human-readable activity description (stacks in chat as activity items)
```json
{ "action": "Creating", "target": "src/components/Hero.tsx", "details": "string", "category": "creating|modifying|reading|deleting|analyzing|building" }
```

**tool_call** — AI invoked a tool
```json
{ "id": "tool_call_uuid", "tool": "create_file|edit_file|...", "params": { "path": "...", "content": "..." } }
```

**tool_result** — tool execution result
```json
{ "id": "tool_call_uuid", "tool": "create_file", "success": true, "output": "string (truncated to 8000)", "duration_ms": 45, "iteration": 1 }
```

**message** — final AI text response
```json
{ "content": "string" }
```

**error** — build error
```json
{ "error": "string" }
```

**complete** — build session finished
```json
{ "iterations": 5, "tokens_used": 45000, "files_changed": true, "message": "string", "build_status": "completed|failed", "build_message": "string", "build_required": false, "prompt_tokens": 30000, "completion_tokens": 15000, "model": "claude-sonnet-4-5" }
```

**summarization_complete** — conversation history was compacted
```json
{ "old_tokens": 50000, "new_tokens": 8000, "reduction_percent": 84, "turns_compacted": 12, "turns_kept": 3, "message": "string", "compacted_history": [...] }
```

### User Events (channel: App.Models.User.{id})
**UserCreditsUpdatedEvent** — after each build, credits balance pushed to user
**ProjectStatusUpdatedEvent** — project build status changed (for project list real-time updates)

### Webhook Events (builder → Laravel HTTP)
POST /api/builder/webhook with X-Server-Key header
Body: { session_id, event_type, data, timestamp }
event_type values: status|thinking|action|tool_call|tool_result|message|error|complete|summarization_complete
Also accepted (silently ignored): plan|iteration_start|retry|token_usage|tool_timeout|tool_retry|credit_warning|credit_exceeded

---

## D. Builder Binary Communication Protocol

### Laravel → Builder (HTTP, X-Server-Key auth)

**Start session:** POST {builder.url}/api/run
```json
{
  "goal": "user prompt",
  "max_iterations": 20,
  "history": [...],
  "is_compacted": false,
  "config": {
    "provider": "anthropic",
    "agent": { "api_key": "...", "base_url": "...", "model": "claude-sonnet-4-5", "max_tokens": 8192, "provider_type": "anthropic", "remaining_build_credits": 50000 },
    "summarizer": { "api_key": "...", "base_url": "...", "model": "...", "max_tokens": 1500, "provider_type": "..." },
    "suggestions": { "api_key": "...", "base_url": "...", "model": "...", "provider_type": "..." }
  },
  "workspace_id": "project-uuid",
  "webhook_url": "https://app.com/api/builder/webhook",
  "template": { "url": "...", "template_id": "...", "template_name": "..." },
  "laravel_url": "https://app.com",
  "pusher": { "app_id": "...", "key": "...", "secret": "...", "cluster": "mt1" },
  "project_capabilities": {
    "firebase": { "enabled": true, "collection_prefix": "projects/uuid" },
    "storage": { "enabled": true, "max_file_size_mb": 10, "allowed_file_types": [...] }
  },
  "theme_preset": { "id": "ocean", "name": "Ocean", "description": "...", "light": {...}, "dark": {...} }
}
```
Response: `{ "session_id": "uuid" }`

**Follow-up chat:** POST {builder.url}/api/chat/{sessionId}
```json
{ "message": "...", "history": [...], "is_compacted": false, "config": {...} }
```

**Get status:** GET {builder.url}/api/status/{sessionId}
**Stop session:** POST {builder.url}/api/stop/{sessionId}
**Get workspace files:** GET {builder.url}/api/files-workspace/{workspaceId}
**Get specific file:** GET {builder.url}/api/file-workspace/{workspaceId}?path=src/App.tsx
**Update file:** PUT {builder.url}/api/file-workspace/{workspaceId} { path, content }
**Trigger build:** POST {builder.url}/api/build-workspace/{workspaceId}
**Get build output:** GET {builder.url}/api/build-output-workspace/{workspaceId} → ZIP file
**Apply theme:** PUT {builder.url}/api/theme-workspace/{workspaceId} { light: {...}, dark: {...} }
**List workspaces:** GET {builder.url}/api/workspaces → { workspace_ids: [...] }
**Cleanup workspaces:** POST {builder.url}/api/cleanup-workspaces { workspace_ids: [...] }
**Get suggestions:** GET {builder.url}/api/suggestions/{sessionId}

### Builder → Laravel (HTTP webhook)
POST {laravel_url}/api/builder/webhook
Headers: X-Server-Key: {builder.server_key}
Body: { session_id, event_type, data, timestamp }

### Key Insight: Dual Real-time Path
1. Pusher path: Builder sends events DIRECTLY to Pusher. Laravel webhook only persists data.
2. Reverb path: Builder sends events to Laravel webhook, which re-broadcasts via Reverb.
Both paths are supported. Admin configures which to use in system_settings.integrations.

### Build Output Flow
After AI agent completes:
1. Builder runs `npm install` (if node_modules missing)
2. Builder runs `npm run build` → produces dist/ folder
3. Builder calls webhook with complete event
4. Laravel calls GET /api/build-output-workspace/{id} → downloads ZIP of dist/
5. Laravel extracts ZIP to storage/previews/{projectId}/
6. Laravel injects __APP_CONFIG__ and meta tags into index.html
7. Preview served at /preview/{projectId} or /app/{projectId}

---

## E. Plugin System Architecture

### Plugin Manifest (plugin.json)
```json
{
  "name": "PayPal",
  "slug": "paypal",
  "description": "Accept recurring payments via PayPal subscriptions",
  "version": "1.0.0",
  "author": "...",
  "author_url": "...",
  "type": "payment_gateway",
  "icon": "plugins/paypal/icon.svg",
  "main_class": "src/PayPalPlugin.php",
  "namespace": "App\\Plugins\\PaymentGateways\\PayPalPlugin",
  "requirements": { "php": ">=8.2", "laravel": ">=11.0" },
  "migrations": []
}
```

### Plugin Interface (contracts/Plugin.php)
Methods: getName, getDescription, getType, getIcon, getVersion, getAuthor, getAuthorUrl,
isConfigured, validateConfig(array), getConfigSchema(): array

Config schema field types: text|password|textarea|toggle|select
Each field: { name, label, type, required?, sensitive?, placeholder?, help?, default?, options?, rows? }

### Payment Gateway Plugin Interface
Extends Plugin with: createCheckoutSession, handleWebhook, cancelSubscription, getPortalUrl

### Plugin Loading
- Plugins stored in app/Plugins/PaymentGateways/{PluginName}/
- DB record in plugins table (slug, class, config encrypted)
- PluginManager loads active plugins, instantiates class, injects DB config
- Payment gateways registered as available payment methods in billing flow

### Built-in Plugins
1. Stripe — primary gateway (not in plugins table, built-in)
2. PayPal — plugin (paypal slug)
3. BankTransfer — plugin (bank_transfer slug), manual approval flow

---

## F. Subscription & Credits System

### Plan Limits (enforced fields, not just display)
- max_projects: null=unlimited, 0=none, N=limit
- monthly_build_credits: -1=unlimited, 0=none, N=token count
- allow_user_ai_api_key: bool — if true, user can bypass platform credits
- enable_subdomains + max_subdomains_per_user
- enable_custom_domains + max_custom_domains_per_user
- enable_firebase + allow_user_firebase_config
- enable_file_storage + max_storage_mb + max_file_size_mb + allowed_file_types

### Credit System
- Credits = tokens (1 credit = 1 AI token)
- Typical project build ≈ 300,000 tokens
- Credits deducted per build from user.build_credits
- If user.isUsingOwnAiApiKey() → credits NOT deducted, usage still tracked
- Monthly reset: ResetBuildCredits cron sets build_credits = plan.monthly_build_credits
- Low credits notification: < 20% remaining triggers notification

### Billing Flow
1. User selects plan → chooses payment method (Stripe/PayPal/BankTransfer/ReferralCredits)
2. Stripe: Checkout session → webhook confirms → subscription activated
3. PayPal: Orders API → capture → subscription activated
4. BankTransfer: User gets instructions → admin approves → subscription activated
5. ReferralCredits: If balance >= plan price → direct activation, no payment gateway

### Referral System
- User gets referral code (auto-generated or custom slug)
- Referred user signs up via /r/{code} → referral tracked
- On referred user's first paid subscription → referrer gets commission
- Commission type: purchase_commission (% of plan price as referral credits)
- Referral credits can be used to pay for plans (billing_redemption)
- Can also be converted to build credits (build_credit_conversion)

---

## G. Key Business Rules Discovered

1. **Dual API key mode**: Users on plans with allow_user_ai_api_key=true can use their own
   OpenAI/Anthropic/etc keys. This bypasses platform credit deduction entirely.
   The builder binary receives the user's key in the config payload.

2. **Builder is a registered server**: Admin registers builder binary instances in the builders
   table with URL, port, and server_key. Plans point to specific builders. Multiple builders
   supported for load distribution.

3. **Projects use UUID PKs**: Converted from bigint in Jan 2026. All project IDs are UUIDs.

4. **Conversation history has two forms**:
   - conversation_history: full history (user+assistant+action entries)
   - compacted_history: summarized older turns (returned by builder in summarization_complete)
   - getHistoryForBuilder() filters to only user+assistant (strips action entries)
   - getHistoryForBuilderOptimized() uses compacted if available, prepends custom_instructions

5. **Repeated prompt detection**: Project.detectRepeatedPrompts() uses Jaccard similarity
   (threshold 0.5) on last 5 user messages. If ≥2 similar prompts found, appends a NOTE
   to the prompt telling AI to try a different approach.

6. **Custom domain verification**: A record only (no CNAME). User points domain to server IP.
   SSL via Let's Encrypt (optional, configured in system_settings).

7. **Firebase is optional per-project**: Projects can use system Firebase or their own config.
   Firebase config is encrypted in DB. Used for real-time DB features in generated apps.

8. **File storage is plan-gated**: Files uploaded via dashboard or generated app API.
   Storage tracked per-project (storage_used_bytes). Plan enforces max_storage_mb.

9. **Template auto-selection**: TemplateClassifierService classifies user's prompt into a
   category, then selects matching template filtered by user's plan.

10. **Concurrent build prevention**: Only one active build per user at a time (checked by
    querying projects with build_status='building').

11. **Build output injection**: After build, Laravel injects window.__APP_CONFIG__ into
    index.html with apiUrl, projectId, apiToken, firebase config. This is how generated
    apps know their runtime config.

12. **Preview inspector**: Separate from published site. /app/{project} route injects
    inspector script on-the-fly (not stored in files). /preview/{project} is clean.

13. **Soft deletes + purge**: Projects soft-deleted, then PurgeOldTrashedProjects cron
    permanently deletes after 30 days.

14. **Stale session detection**: CheckStaleBuildSessions cron marks sessions as failed if
    build_status='building' but no recent activity.

15. **Sound settings**: Users can configure chat sounds (enabled, style, volume).
    Styles: minimal|playful|retro|sci-fi. Stored in user_ai_settings.

---

## H. Firebase Architecture

Firebase is used as a **real-time database** for generated websites, NOT for auth or hosting.

- System Firebase: Admin configures one Firebase project in system_settings
- Custom Firebase: Users on plans with allow_user_firebase_config=true can use their own
- firebase_config (encrypted): client-side SDK config {apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId}
- firebase_admin_service_account (encrypted): server-side admin SDK credentials
- Collection prefix: projects/{projectId} — each project gets its own namespace
- window.__APP_CONFIG__.firebase injected into built sites for client-side SDK init
- FirebaseAdminService: server-side operations (reading/writing Firestore from Laravel)
- FirebaseService: returns config for injection into built sites
- BuilderFirestoreController: allows builder AI agent to read Firestore collections

⚠️ Firebase is NOT used for file storage (that's S3/R2) or auth (that's Laravel sessions).
It's purely for generated websites that need real-time data features.

---

## I. Identified Gaps / Problems in Webby

1. ⚠️ **No Stripe built-in**: Stripe is referenced but not in the plugins table — it appears
   to be a built-in gateway. Our rebuild should make Stripe a proper plugin too.

2. ⚠️ **Builder binary is a black box**: The Go binary can't be debugged or modified.
   Our TypeScript ai-service is the biggest improvement — full source control.

3. ⚠️ **Pusher dependency**: Webby requires Pusher (paid service) for real-time.
   Our rebuild uses Socket.io (self-hosted, free).

4. ⚠️ **No proper API versioning**: All routes are web routes with Inertia, no REST API.
   Our rebuild has a proper /api/v1/ REST API.

5. ⚠️ **Custom domain SSL is manual/cron**: Let's Encrypt provisioning via cron is fragile.
   Consider using Caddy or Traefik for automatic SSL in our rebuild.

6. ⚠️ **Preview served from local disk**: Build output stored in storage/previews/ on the
   same server. Our rebuild should serve from S3/R2 or a CDN.

7. ⚠️ **No proper job queue for builds**: Builds are synchronous HTTP calls to the builder.
   Our rebuild uses BullMQ for proper async job management.

8. ⚠️ **ZhipuAI uses Anthropic-compatible API**: ZhipuAI's z.ai endpoint uses Anthropic
   message format. Our ai-service should handle this adapter pattern.

9. ⚠️ **No rate limiting on builder proxy**: Any authenticated user can spam builds.
   Our rebuild should add rate limiting per user.

10. ⚠️ **Suggestions endpoint is separate from builder**: /api/suggestions/{sessionId} is
    a separate call. We should integrate this into the main chat flow.

---

## J. Technology Mapping (Laravel → Node.js)

| Laravel Component | Node.js Equivalent |
|---|---|
| Laravel Eloquent ORM | Prisma 6.x |
| Laravel Migrations | Prisma Migrations |
| Laravel Queue (Redis) | BullMQ 5.x |
| Laravel Reverb / Pusher | Socket.io 4.x |
| Laravel Echo (frontend) | socket.io-client |
| Laravel Auth (sessions) | NextAuth.js v5 |
| Laravel Sanctum (API tokens) | JWT (jsonwebtoken) |
| Inertia.js | Next.js App Router |
| Laravel Storage (S3) | AWS SDK v3 / @aws-sdk/client-s3 |
| Laravel Mail | Nodemailer + React Email |
| Laravel Cron (Kernel.php) | BullMQ scheduled jobs |
| Laravel Events | Socket.io events |
| Laravel Policies | Express middleware |
| Laravel Observers | Prisma middleware |
| Laravel Encryption | Node crypto (AES-256-GCM) |
| Laravel Config | dotenv + zod validation |
| Laravel Artisan Commands | ts-node scripts |
| Sentry (Laravel) | @sentry/node |
| Laravel Telescope | (skip — use proper APM) |
| Blade templates | React components |
| Inertia shared props | Next.js layout server components |
| Laravel Socialite | NextAuth.js providers |
| Laravel Horizon | BullMQ Dashboard |
