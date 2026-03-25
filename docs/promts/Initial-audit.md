# KIRO AUDIT PROMPT — Document Quality & Accuracy Review
## Purpose: Verify all generated spec documents against actual source code
## Reference: Original generation prompt at `docs/prompts/Initial.md`
## Rule: Zero assumptions allowed. Every claim must be traceable to a source file.

---

## AUDIT MISSION

You generated specification documents for the WebSwiftAI rebuild. Now you must audit
every single document you produced by going back to the source material and verifying
each claim, number, field name, route, event, and architectural decision against actual
evidence in the codebase.

This is not a review pass. This is a line-by-line evidence check.

**The three failure modes you are auditing for:**

1. **Assumption** — You stated something as fact without finding it in a source file
2. **Inference Error** — You found something in the code but misread what it does
3. **Gap** — Something exists in the source code that is missing from your documents

For every item you check, you must cite the exact file and line number that proves it.
If you cannot cite a source, you must mark it as UNVERIFIED and flag it for human review.

---

## AUDIT RULES

Before starting, internalize these rules. They apply to every single check below.

```
RULE 1 — NO ASSUMPTIONS
If a field name, value, route, event, or behaviour cannot be traced to a specific
file in the codebase OR to the confirmed binary facts in docs/prompts/Initial.md,
it must be marked UNVERIFIED.

RULE 2 — CITE EVERYTHING
Every verified item must show: [filename:line_number] or [binary_confirmed]
"I believe this is correct" is not acceptable.
"Confirmed in database/migrations/2026_01_17_165412_create_projects_table.php:23" is.

RULE 3 — COUNT MATTERS
If you said "there are X tables" — count them from migrations and verify.
If you said "there are Y API endpoints" — count them from routes/api.php and verify.
If you said "Z events exist" — count them from app/Events/ and verify.

RULE 4 — FIELD NAMES ARE EXACT
Column names, JSON keys, route paths, event names, middleware names — these must
match the source code character for character. "close enough" is wrong.

RULE 5 — TECHNOLOGY CHOICES NEED JUSTIFICATION
Every technology choice in Document 1 must be justified by either:
  a) A constraint stated in docs/prompts/Initial.md
  b) Something discovered in the source code scan
  c) A clear architectural reason stated explicitly
"It's a good choice" is not a justification.

RULE 6 — BINARY FACTS ARE GROUND TRUTH
The 14 confirmed facts in docs/prompts/Initial.md section "CONFIRMED BINARY FACTS"
cannot be contradicted. If your documents conflict with any of those 14 points,
the document is wrong, not the binary facts.
```

---

## AUDIT SECTION 1 — Intelligence Report Verification

The Intelligence Report was your foundation. If this is wrong, everything built on it
is also wrong. Verify every section.

### 1A — Database Schema Completeness

```
ACTION: Open database/migrations/ and list every migration file in chronological order.
Count the total number of tables created (not modified, not dropped — created).

For each table in your Intelligence Report schema:
  ✓ Find the exact migration file that creates it
  ✓ Verify every column name matches the migration exactly
  ✓ Verify every data type matches (varchar vs string vs text vs json vs longtext)
  ✓ Verify nullable/required status matches
  ✓ Verify default values match
  ✓ Verify indexes and foreign keys match
  ✗ Flag any column in your report that doesn't exist in the migration
  ✗ Flag any column in the migration that's missing from your report

SPECIFIC CHECKS — these are high-risk fields often assumed incorrectly:

Projects table:
  [ ] Is the primary key `id` (integer) or `uuid`? Find the exact migration.
  [ ] Does `conversation_history` store JSON or TEXT? Find the column definition.
  [ ] Does `compacted_history` exist as a separate column? Find it or flag as missing.
  [ ] What is the exact column name for the build session reference?
  [ ] Is `theme_preset` a string/slug or a foreign key integer?
  [ ] Does `api_token` exist on projects? Find the migration that adds it.
  [ ] What are the exact enum values for project status?

Users table:
  [ ] What is the exact column name for build credits? (build_credits? credits? tokens?)
  [ ] What are the exact enum values for user role?
  [ ] What are the exact enum values for user status?
  [ ] Does `referred_by_id` exist or is it a different column name?

Plans table:
  [ ] Is Firebase configuration stored as separate boolean columns or JSON?
  [ ] Is `subdomain_settings` a boolean or JSON object?
  [ ] What is the exact column name for the AI provider reference on plans?

Builders table:
  [ ] Does `max_iterations` have a default value? What is it exactly?
  [ ] Is there a `system_prompt_override` column or was that assumed?

AI Providers table:
  [ ] How is model pricing stored? Separate columns or JSON array?
  [ ] What is the exact column name for the API key?
  [ ] Is the API key encrypted? What encryption method? Find the cast definition in the model.

System Settings table:
  [ ] What is the exact column type for encrypted JSON settings?
  [ ] Find the migration that adds encrypted_json type — what does it actually do?

Report format for each table:
  TABLE: {table_name}
  Migration file: {exact filename}
  Columns verified: {count matched} / {count in migration}
  Discrepancies: {list any mismatches}
  Missing from your report: {columns in migration not in your schema}
  Assumed in your report: {columns in your schema not in migration}
```

### 1B — API Surface Completeness

```
ACTION: Open routes/api.php and routes/web.php completely.
List every route defined. Count the total.

For each route group in your Intelligence Report:
  ✓ Verify the exact HTTP method (GET/POST/PUT/PATCH/DELETE)
  ✓ Verify the exact path string (character for character)
  ✓ Verify the controller class and method name
  ✓ Verify every middleware applied to that route
  ✗ Flag routes in your report that don't exist in routes files
  ✗ Flag routes in routes files that are missing from your report

SPECIFIC CHECKS:

Builder/Chat routes:
  [ ] Is the chat endpoint POST or does it use a different method?
  [ ] Does a route for stopping a build exist? What is its exact path?
  [ ] Is there a route for compacting conversation history? What is it?
  [ ] What middleware protects the builder routes?

Payment routes:
  [ ] Are PayPal routes defined in routes/api.php or are they plugin-registered?
  [ ] What is the exact webhook path for Stripe? (not assumed — find it)
  [ ] What is the exact webhook path for PayPal?
  [ ] What is the exact webhook path for the builder binary callback?

Admin routes:
  [ ] Are admin routes in api.php, web.php, or a separate file?
  [ ] What middleware class enforces admin access? (EnsureAdminAccess.php — but what is its alias?)

Report format:
  ROUTES AUDIT SUMMARY:
  Total routes in source: {exact count}
  Total routes in your document: {count}
  Routes in source but missing from doc: {list}
  Routes in doc but not in source: {list}
  Method mismatches: {list}
  Path mismatches: {list}
  Middleware mismatches: {list}
```

### 1C — Event System Completeness

```
ACTION: Open app/Events/ completely. List every event class.

For each event in your Intelligence Report:
  ✓ Find the exact PHP class file
  ✓ Verify the exact data properties broadcast by that event
  ✓ Verify the broadcast channel name format
  ✗ Flag events in your report that don't have a matching PHP class
  ✗ Flag PHP event classes missing from your report

SPECIFIC CHECK — broadcast channel names:
  Open routes/channels.php
  List every channel definition
  Verify the channel naming format you used in Document 4 matches exactly
  A wrong channel name means the frontend will never receive the event.

Report format:
  EVENTS AUDIT SUMMARY:
  Total event classes in source: {count}
  Total events in your document: {count}
  Events missing from doc: {list}
  Events in doc with no source class: {list}
  Channel name mismatches: {list}
  Payload field mismatches: {list per event}
```

### 1D — Builder Binary Facts Cross-Check

```
The 14 confirmed binary facts from docs/prompts/Initial.md are ground truth.
For each fact, verify your documents do not contradict it.

FACT 1: Generated websites are React + TypeScript + Vite + Tailwind + shadcn/ui + lucide-react
  [ ] Does Document 5 specify this exact stack for the workspace template?
  [ ] Does Document 8's frontend spec use the same stack for the builder output?
  [ ] Is there any place in your documents where you assumed a different output format?

FACT 2: Builder HTTP API runs on port 8080 with exact routes listed
  [ ] Does Document 5 define exactly these routes and no others?
      POST /build/:session_id
      POST /chat/:session_id
      GET  /files/:session_id
      GET  /status/:session_id
      POST /stop/:session_id
      POST /reset/:session_id
      POST /cleanup-workspaces
      GET  /files-workspace/:id
      GET  /theme-workspace/:id
      GET  /build-workspace/:id
  [ ] Did you add any routes not in this confirmed list?
  [ ] Are you missing any routes from this confirmed list?

FACT 3: Auth header is X-Server-Key
  [ ] Is this header name used exactly in Document 3 webhook spec?
  [ ] Is this header name used exactly in Document 5 service spec?

FACT 4: Confirmed AI tool names
  [ ] Does Document 5 include ALL of these exact tool names?
      create_file, edit_file, read_file, list_files, delete_file,
      rename_file, batchEditFiles, analyzeProject, listComponents,
      fetchTemplates, validateTypeScript
  [ ] Did you add any tool names not in this confirmed list?
  [ ] Are you missing any from this confirmed list?

FACT 5: Protected files list
  [ ] Does Document 5 enforce protection for ALL of these exact paths?
      vite.config.ts, vite.config.js, tsconfig.json, package.json,
      package-lock.json, index.html, src/main.tsx, src/index.css,
      postcss.config.js, .npmrc, .yarnrc
  [ ] Did you include any files not in this confirmed list?

FACT 6: Real-time uses Pusher in the original (Socket.io in our rebuild)
  [ ] Does Document 4 correctly state we use Socket.io (not Pusher)?
  [ ] Does any part of your documents suggest using Pusher?

FACT 7-14: Check all remaining binary facts against your documents.
  [ ] Is conversation compaction mentioned in Document 2 schema (compacted_history column)?
  [ ] Is the build pipeline order correct: agent loop → npm install → npm build → webhook?
  [ ] Does validateTypeScript use esbuild, not tsc?
  [ ] Are workspace paths ./storage/workspaces/{session_id}/ exactly as confirmed?
  [ ] Does the log format match confirmed strings?
  [ ] Are all AI provider model names exactly as confirmed (not assumed)?

Report format:
  BINARY FACTS CROSS-CHECK:
  Facts fully honoured in documents: {count} / 14
  Facts contradicted: {list with exact contradiction}
  Facts partially implemented: {list with what's missing}
```

---

## AUDIT SECTION 2 — Document 1 (Architecture) Audit

```
For every architectural decision in Document 1:

MONOREPO STRUCTURE:
  [ ] Is Turborepo specified in docs/prompts/Initial.md as mandatory? Verify.
  [ ] Is every folder in your structure justified by something found in the source scan?
  [ ] Did you include an `ai-service` package that matches the binary's architecture?
  [ ] Is the port allocation (3000/4000/4001) consistent across ALL documents?
       Check: Document 1, Document 3, Document 5, Document 10 — do they all agree?

TECHNOLOGY STACK:
  For each technology listed, verify it was either:
    a) Mandated in docs/prompts/Initial.md, OR
    b) Justified by something in the source code scan
  
  [ ] Next.js 15 — mandated in prompt? Yes/No. Cite line number in Initial.md.
  [ ] Express.js — mandated? Cite.
  [ ] PostgreSQL vs MySQL — which did you choose? Why? Is the reason documented?
  [ ] Prisma — mandated? Cite.
  [ ] Socket.io — justified by binary fact #6? Confirm.
  [ ] BullMQ — is there evidence of queue usage in Laravel source? What queue driver?
  [ ] shadcn/ui — confirmed in binary as the component library? Cite.
  [ ] NextAuth.js v5 — is this mandated or assumed? Cite source.

ENVIRONMENT VARIABLES:
  [ ] Open config/ folder in Laravel source.
  [ ] Open .env.example in Laravel source.
  [ ] Is every external service in your .env.example accounted for?
  [ ] Are there services in Laravel's config/ that you missed?
  [ ] Did you assume any env vars that don't appear in the source?

Report format:
  DOCUMENT 1 AUDIT:
  Architectural decisions verified: {count}
  Assumed decisions (no source citation): {list}
  Technology choices justified: {count} / {total}
  Unjustified technology choices: {list}
  Port conflicts across documents: {list}
  Missing env vars: {list}
  Assumed env vars: {list}
```

---

## AUDIT SECTION 3 — Document 2 (Prisma Schema) Audit

```
This is the highest-risk document. A wrong schema means the entire codebase
is built on a broken foundation.

COMPLETE SCHEMA COMPARISON:
  ACTION: Side by side — your Prisma schema vs every migration file.

  For every model in your schema:
    [ ] Does a corresponding migration exist?
    [ ] Does every Prisma field have a matching column in the migration?
    [ ] Are data types correctly mapped?
        - Laravel string → Prisma String (VARCHAR 255)
        - Laravel text → Prisma String @db.Text
        - Laravel longText → Prisma String @db.LongText
        - Laravel json/jsonb → Prisma Json
        - Laravel unsignedBigInteger → Prisma BigInt or Int
        - Laravel uuid → Prisma String @db.Uuid or @default(uuid())
        - Laravel boolean → Prisma Boolean
        - Laravel decimal → Prisma Decimal
        - Laravel timestamp → Prisma DateTime
        - Laravel softDeletes → Prisma DateTime? (deletedAt)
    [ ] Are nullable fields marked correctly (field? in Prisma)?
    [ ] Are default values correct?
    [ ] Are unique constraints correct?
    [ ] Are indexes defined?

  HIGH-RISK CHECKS:

  [ ] Projects model — is the PK uuid or integer?
      Find migration: 2026_01_22_000000_convert_projects_to_uuid.php
      What exactly does it do? Does your schema reflect this correctly?

  [ ] Subscription model — what are the EXACT status enum values?
      Find them in the migration or model. Do not guess.

  [ ] Transaction model — what are the EXACT type enum values?
      Find them in the migration or model.

  [ ] SystemSetting model — how is encrypted JSON stored?
      Find migration: 2026_01_28_034841_add_encrypted_json_type...
      Does your Prisma schema handle this correctly?

  [ ] BuildCreditUsage model — does `used_own_api_key` boolean exist?
      Find migration: 2026_01_24_055938_add_used_own_api_key...
      Is it in your schema?

  [ ] UserAiSettings model — list every AI provider key column.
      Check: anthropic (2026_01_23), grok+deepseek (2026_01_24), zhipu (2026_01_25)
      Are all four providers in your schema?

  [ ] Plugin model — does a `migrations` JSON column exist?
      Find migration: 2026_02_01_151838_add_migrations_to_plugins_table.php
      Is it in your schema?

  [ ] LandingSection/LandingItem/LandingContent — are all three separate tables?
      Find: 2026_02_02_051733_create_landing_builder_tables.php
      Does your schema have all three?

  RELATIONSHIPS:
  [ ] Is every hasMany/belongsTo relationship in your schema backed by a foreign key
      in the actual migration?
  [ ] Are cascade delete rules correct? Find them in the migrations.
  [ ] Are any relationships assumed that don't have a foreign key in source?

  MISSING MODELS CHECK:
  [ ] Go through every model file in app/Models/
      For each model: is there a corresponding Prisma model in your schema?
      List any model files that have no Prisma equivalent.

Report format:
  DOCUMENT 2 AUDIT:
  Total migrations analysed: {count}
  Total tables in source: {count}
  Total models in your Prisma schema: {count}
  Missing models (in source, not in schema): {list}
  Extra models (in schema, not in source): {list}
  Field mismatches per model: {list each with detail}
  Type mapping errors: {list}
  Nullable mismatches: {list}
  Missing relationships: {list}
  Assumed relationships: {list}
```

---

## AUDIT SECTION 4 — Document 3 (API Specification) Audit

```
ROUTE COVERAGE:
  [ ] Take your routes audit from Section 1B above.
  [ ] Every route found in routes/api.php must have a spec entry in Document 3.
  [ ] Every spec entry must have a matching route in routes/api.php.
  [ ] No invented routes.

REQUEST/RESPONSE SCHEMAS:
  For each endpoint, verify:
  [ ] Request body fields match what the corresponding FormRequest class validates
      (check app/Http/Requests/ for validation rules)
  [ ] Response fields match what the controller actually returns
      (check the controller method — what does it return/resource does it use?)
  [ ] HTTP status codes match what the controller actually returns

MIDDLEWARE VERIFICATION:
  [ ] Open app/Http/Middleware/ and list every middleware class
  [ ] For each middleware, verify its alias in bootstrap/app.php or Kernel.php
  [ ] Does Document 3 use correct middleware names (aliases, not class names)?

BUILDER-SPECIFIC ENDPOINTS:
  These are highest risk — verify each one:
  
  [ ] POST /projects/:id/chat/message
      - What exactly does ChatController@store do?
      - Does it start the build synchronously or queue it?
      - What does it return — 200 with data, or 202 Accepted?
      - What request validation exists?

  [ ] POST /projects/:id/publish
      - What does ProjectPublishController actually do?
      - Does it call the builder binary directly or queue a job?
      - What is the response shape?

  [ ] Custom domain endpoints
      - What does ProjectCustomDomainController do exactly?
      - How does DNS verification work — polling or webhook?

  [ ] Builder webhook (incoming FROM binary)
      - What does BuilderWebhookController expect as payload?
      - What headers does it validate?
      - What does it do with the payload?

  [ ] Builder proxy
      - What does BuilderProxyController do?
      - Which routes does it proxy to the binary?
      - How does it handle authentication in both directions?

Report format:
  DOCUMENT 3 AUDIT:
  Routes with full verified spec: {count}
  Routes with missing spec: {list}
  Spec entries with no matching route: {list}
  Request schema assumptions (not verified against FormRequest): {list}
  Response schema assumptions (not verified against controller): {list}
  Wrong HTTP status codes: {list}
  Wrong middleware names: {list}
```

---

## AUDIT SECTION 5 — Document 4 (Socket.io Events) Audit

```
Every event in Document 4 must be verified against the source.

[ ] Open app/Events/Builder/ — list every event class
    For each event class:
    - What properties does it broadcast? (check broadcastWith() method)
    - What channel does it broadcast on? (check broadcastOn() method)
    - Does your Socket.io equivalent emit the same fields?
    - Are any field names different between PHP and your TypeScript?

[ ] Open app/Events/ root — list non-builder events
    ProjectStatusUpdatedEvent — what payload does it send?
    UserCreditsUpdatedEvent — what payload does it send?
    UserNotificationEvent — what payload does it send?

[ ] Open routes/channels.php
    What are the exact channel definitions?
    Are they private channels, presence channels, or public?
    Does your Socket.io room naming match the channel naming convention?

[ ] Open app/Listeners/ — are there listeners that transform event data?
    SyncProjectBuildStatus — what does it do to the event before broadcasting?
    TrackBuildCreditUsage — does it emit its own event?

[ ] Open resources/js/hooks/useBuilderReverb.ts and useBuilderPusher.ts
    What event names does the frontend listen for EXACTLY?
    Are your Socket.io event names identical to what the frontend expects?
    (This is critical — a single character difference breaks real-time)

[ ] Open resources/js/hooks/useUserChannel.ts
    What user-specific events does it listen for?
    Does your Document 4 cover all of them?

Report format:
  DOCUMENT 4 AUDIT:
  Total event classes in source: {count}
  Total events in Document 4: {count}
  Events missing from Document 4: {list}
  Events in Document 4 with no source class: {list}
  Payload field mismatches: {list per event}
  Channel naming mismatches: {list}
  Frontend hook event name mismatches: {list}
```

---

## AUDIT SECTION 6 — Document 5 (AI Service) Audit

```
This document has the highest assumption risk because the core logic is in a binary.
Audit what CAN be verified and explicitly flag what cannot.

VERIFIABLE ITEMS:

[ ] HTTP API surface — cross-check against binary facts in docs/prompts/Initial.md
    Are all 10 routes present? Are there any extra routes you invented?

[ ] Tool list — cross-check against binary confirmed tools
    Are all 11 tools present? Did you add any tools not in the confirmed list?

[ ] Protected files list — cross-check against binary confirmed list
    Are all 11 protected files listed? Did you add or remove any?

[ ] Workspace path — is ./storage/workspaces/{session_id}/ used exactly?

[ ] Log format strings — do your logging calls match the confirmed log format?
    iteration=, prompt_tokens=, files_changed=, tool_calls=, remaining_credits=

[ ] Build pipeline order — is it:
    1. Agent loop
    2. npm install (conditional)
    3. npm run build
    4. webhook callback
    In that exact order?

[ ] validateTypeScript — does your implementation use esbuild, not tsc?

[ ] Conversation compaction — is there an implementation?
    Does it store result in compacted_history (matching the DB column name)?

[ ] max_iterations — where does this value come from?
    Open app/Models/Builder.php — is max_iterations a real column?
    How does the Laravel app pass this to the binary?
    Does your service receive it the same way?

NON-VERIFIABLE ITEMS (flag explicitly):

These items cannot be verified from source code or binary analysis.
Your document must clearly mark them as DESIGNED (not copied from Webby):

[ ] System prompt content — explicitly marked as original design?
[ ] Agent decision logic (when to stop iterating) — marked as original design?
[ ] Tool execution error handling strategies — marked as original design?
[ ] Workspace template content (the starter React app) — marked as original design?

Report format:
  DOCUMENT 5 AUDIT:
  Verifiable items confirmed: {count} / {total verifiable}
  Verifiable items with discrepancies: {list}
  Non-verifiable items correctly marked as DESIGNED: {count} / 4
  Non-verifiable items incorrectly presented as fact: {list}
  Binary fact contradictions: {list}
```

---

## AUDIT SECTION 7 — Document 6 (Background Jobs) Audit

```
[ ] Open app/Console/Commands/ — list every command class
    For each command:
    - What does it actually do? Read the handle() method.
    - What is its cron schedule? Check app/Console/Kernel.php or routes/console.php
    - Does your Document 6 job spec match what the command actually does?
    - Does your cron expression match the actual schedule?

SPECIFIC CHECKS:

[ ] ResetBuildCredits — when does it run? What exactly does it reset?
    Is it a full reset or a partial top-up?
    Does it use the plan's build_credits value? Find where this is defined.

[ ] CheckStaleBuildSessions — what defines "stale"?
    Is there a timeout value defined in the code? What is it?
    Does your document state the same timeout?

[ ] ManageSubscriptions — what subscription states does it handle?
    Expiry? Renewal reminders? Grace period enforcement?
    Read the actual command logic — does your spec match?

[ ] ProvisionCustomDomainSsl — how does SSL provisioning actually work?
    Does it call an external service? Which one?
    Is Let's Encrypt/ACME actually referenced in the code?

[ ] CleanBuilderWorkspaces — what age threshold triggers cleanup?
    Is there a configurable value or is it hardcoded?

[ ] PurgeOldTrashedProjects — what is the retention period?
    Is it hardcoded or configurable via system settings?

[ ] ProcessDataExport — open app/Jobs/ProcessDataExport.php
    What data does it actually export?
    What format (ZIP, CSV, JSON)?

Report format:
  DOCUMENT 6 AUDIT:
  Total commands in source: {count}
  Total jobs in Document 6: {count}
  Missing jobs: {list}
  Cron schedule mismatches: {list with correct vs your version}
  Behaviour description mismatches: {list}
  Assumed retention periods/timeouts (not found in code): {list}
```

---

## AUDIT SECTION 8 — Document 7 (Plugin System) Audit

```
[ ] Open app/Contracts/Plugin.php
    What methods does the Plugin interface define exactly?
    Does your TypeScript Plugin interface match these methods?

[ ] Open app/Contracts/PaymentGatewayPlugin.php
    What methods does it define beyond base Plugin?
    Does your PaymentGatewayPlugin interface match?

[ ] Open app/Plugins/PaymentGateways/PayPal/plugin.json
    What is the exact manifest structure?
    Does your PluginManifest TypeScript type match every field?

[ ] Open app/Plugins/PaymentGateways/BankTransfer/plugin.json
    Are the manifest fields identical to PayPal or different?

[ ] Open app/Services/PluginManager.php
    How are plugins loaded? From filesystem, from DB, or both?
    How is a plugin activated/deactivated?
    How does it handle plugin migrations?
    Does your PluginManager TypeScript class match this logic?

[ ] Open app/Plugins/PaymentGateways/PayPal/src/PayPalPlugin.php
    What methods does it implement?
    What is the actual checkout flow?
    Does it use PayPal Orders API or Subscriptions API or both?

[ ] Open app/Plugins/PaymentGateways/BankTransfer/src/BankTransferPlugin.php
    How does the manual approval flow work?
    What events/notifications does it trigger?

Report format:
  DOCUMENT 7 AUDIT:
  Plugin interface methods verified: {count matched} / {count in source}
  Manifest fields verified: {count matched} / {count in source}
  PayPal flow verified against source: Yes/No — discrepancies: {list}
  BankTransfer flow verified against source: Yes/No — discrepancies: {list}
  PluginManager behaviour mismatches: {list}
```

---

## AUDIT SECTION 9 — Document 8 (Frontend) Audit

```
[ ] Open resources/js/pages/ — list every page component
    For each page: does Document 8 have a corresponding route/page spec?
    List any pages in source missing from Document 8.
    List any pages in Document 8 with no source equivalent.

[ ] Open resources/js/types/ — read every TypeScript type definition
    builder.ts — do your TypeScript types in Document 8 match these exactly?
    chat.ts — same check
    billing.d.ts — same check
    admin.d.ts — same check
    notifications.ts — same check
    inspector.ts — same check
    global.d.ts — what shared props are in InertiaPage? Does Document 8 account for them?

[ ] Open resources/js/hooks/ — list every hook
    For each hook: does Document 8 have an equivalent?
    Are the hook names preserved or renamed?
    List any hooks with no equivalent in Document 8.

[ ] Builder UI layout verification:
    Open resources/js/pages/ and find the builder/chat page component
    Does your ASCII wireframe in Document 8 match the actual component structure?
    Are the panels (left/canvas/right or left/right split) correct?

[ ] Open resources/js/lib/theme-presets.ts
    How many theme presets exist?
    What is the data structure of each preset?
    Does Document 8's theme system match this exactly?

[ ] Admin pages verification:
    Check public/build/assets/ for compiled admin page names
    (Admin, AiProviders, Builders, Plans, Plugins, Users, Subscriptions, etc.)
    Does Document 8 have a page spec for every admin page visible in the build output?

[ ] State management verification:
    Does Document 8 specify Zustand? Is this mandated in docs/prompts/Initial.md?
    Does the source use any state management that would inform this choice?

Report format:
  DOCUMENT 8 AUDIT:
  Source pages: {count}
  Document 8 pages: {count}
  Missing pages: {list}
  Extra pages: {list}
  TypeScript type mismatches: {list per type file}
  Hooks missing from Document 8: {list}
  Builder UI layout accurate: Yes/No — discrepancies: {detail}
  Theme preset count: source={count} / document={count}
```

---

## AUDIT SECTION 10 — Document 9 (Phase 1 Plan) Audit

```
[ ] Is every feature in the Phase 1 plan traceable to something in the source code?
    For each sprint task — can you point to a source file that confirms this feature exists?
    List any sprint tasks that were invented without source evidence.

[ ] Are the acceptance criteria testable?
    For each acceptance criterion — can it be tested with a specific action?
    Flag any criterion that is vague or untestable.

[ ] Is the sprint ordering logical?
    Does auth come before billing? Does billing come before builder?
    Is there any task that depends on something built in a later sprint?
    List any dependency violations.

[ ] Do the week estimates reflect solo developer reality?
    Flag any week that contains more work than a solo developer can reasonably complete.
    Be specific — "Week 7 contains X, Y, Z which are each 3+ day tasks."

[ ] Does the plan cover ALL features from the source?
    Use the lang/en/ translation files as your checklist.
    Every feature string in those files represents a feature that must be in Phase 1.
    List any features present in translation files but missing from the sprint plan.

Report format:
  DOCUMENT 9 AUDIT:
  Sprint tasks with verified source evidence: {count} / {total}
  Invented tasks (no source evidence): {list}
  Untestable acceptance criteria: {list}
  Dependency ordering violations: {list}
  Overloaded weeks: {list with detail}
  Features missing from plan (found in lang/ files): {list}
```

---

## AUDIT SECTION 11 — Document 10 (Deployment) Audit

```
[ ] Is every service in the docker-compose.yml justified?
    Each service must correspond to something in the architecture.
    Flag any service that was added without justification.

[ ] Are environment variable names consistent?
    Take your .env.example from Document 10.
    Cross-check every variable name against Document 1's env var list.
    Cross-check against Document 3's API spec (any vars referenced there?).
    Cross-check against Document 5's AI service spec.
    List any inconsistencies.

[ ] Is the deployment platform recommendation justified?
    Is Railway/Render/AWS chosen for a stated reason or assumed?

[ ] Are port numbers consistent with Document 1?

Report format:
  DOCUMENT 10 AUDIT:
  Services in docker-compose verified: {count} / {total}
  Unjustified services: {list}
  Env var inconsistencies across documents: {list}
  Port inconsistencies: {list}
```

---

## AUDIT SECTION 12 — Cross-Document Consistency Check

```
These items must be consistent across ALL documents. Check each one.

[ ] PORT NUMBERS
    The port for Next.js app: Document 1 says {X}, Document 10 says {Y}. Match?
    The port for Express API: consistent across Doc 1, 3, 4, 5, 10?
    The port for AI service: consistent across Doc 1, 5, 10?

[ ] DATABASE NAME
    Is the database name/URL consistent across Doc 1, 2, 10?

[ ] TECHNOLOGY VERSIONS
    Next.js version: consistent across all documents?
    Prisma version: consistent?
    Node.js version: consistent?

[ ] FIELD NAMES USED IN MULTIPLE DOCUMENTS
    project.id — is it uuid or integer? Consistent across Doc 2, 3, 4, 5?
    session_id — is it the same concept in Doc 3, 4, 5?
    build_credits — same column name used in Doc 2, 3, 4, 5?

[ ] WEBHOOK PATH
    The path the builder binary calls back to Laravel/API:
    Is this the same path in Document 3 and Document 5?

[ ] AI SERVICE COMMUNICATION
    Doc 3 says the API communicates with ai-service via {method}.
    Doc 5 says the ai-service receives requests via {method}.
    Do they match?

[ ] SOCKET.IO ROOM NAMING
    Doc 4 defines room names as `project:${id}` and `user:${id}`.
    Does Document 8's frontend hook spec use the same room names?

Report format:
  CROSS-DOCUMENT CONSISTENCY:
  Port conflicts: {list}
  Field name inconsistencies: {list}
  Technology version conflicts: {list}
  Communication method mismatches: {list}
  Room/channel naming inconsistencies: {list}
```

---

## FINAL AUDIT OUTPUT FORMAT

After completing all sections above, produce a single consolidated report:

```
═══════════════════════════════════════════════════
WEBSWIFTAI SPEC AUDIT REPORT
Generated: {date}
Reference: docs/prompts/Initial.md
═══════════════════════════════════════════════════

OVERALL HEALTH SCORE
────────────────────
Total items audited:        {count}
Fully verified:             {count} ({percent}%)
Verified with minor issues: {count} ({percent}%)
Unverified (assumed):       {count} ({percent}%)
Incorrect (contradicted):   {count} ({percent}%)

DOCUMENT-BY-DOCUMENT STATUS
────────────────────────────
Intelligence Report:  {PASS / NEEDS REVISION / FAIL}
Document 1 (Architecture):  {status}
Document 2 (Database):      {status}
Document 3 (API):           {status}
Document 4 (Events):        {status}
Document 5 (AI Service):    {status}
Document 6 (Jobs):          {status}
Document 7 (Plugins):       {status}
Document 8 (Frontend):      {status}
Document 9 (Phase 1 Plan):  {status}
Document 10 (Deployment):   {status}

CRITICAL ISSUES (must fix before implementation)
─────────────────────────────────────────────────
[List every item that would cause a build failure or wrong implementation]

MODERATE ISSUES (should fix before implementation)
───────────────────────────────────────────────────
[List items that would cause bugs or incomplete features]

MINOR ISSUES (fix during implementation)
──────────────────────────────────────────
[List items that are slightly off but won't block progress]

VERIFIED ASSUMPTIONS (intentional design decisions)
─────────────────────────────────────────────────────
[List items that were designed from scratch and are correctly marked as such]

UNVERIFIED ASSUMPTIONS (need human review)
────────────────────────────────────────────
[List items that were stated as fact but have no source citation]

RECOMMENDED ACTION
───────────────────
[One of: APPROVED FOR IMPLEMENTATION / REVISE THESE DOCUMENTS FIRST / MAJOR REVISION REQUIRED]

If not APPROVED: list exactly which documents need revision and what specifically
must be fixed in each one before implementation begins.
═══════════════════════════════════════════════════
```

---

## FINAL INSTRUCTION TO KIRO

Do not rush this audit. Do not skim. Do not assume that because something looks
right it is right.

Every single checkbox in this prompt requires you to open a file, read it, and
compare it to your document. If you cannot open the file or the file does not
exist, say so explicitly rather than guessing.

The purpose of this audit is to catch YOUR mistakes before a developer wastes
weeks building on a wrong foundation. Be harder on yourself than any code reviewer
would be. The goal is not to score well — the goal is to find every error.

When in doubt, mark it UNVERIFIED. A human can resolve an UNVERIFIED item in
5 minutes. A developer discovering a wrong database schema 3 weeks into Sprint 2
costs days of rework.