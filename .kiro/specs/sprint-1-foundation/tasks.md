# Tasks — Sprint 1: Foundation

## Overview

Sprint 1 contains 21 tasks organized into 5 modules. Each task has IMPLEMENT, VERIFY, and DONE WHEN sections. Tasks must be completed in dependency order.

**Modules:**
- Module 1.1.1 — MonorepoScaffold (T-01 to T-04)
- Module 1.1.2 — DatabaseSetup (T-05 to T-07)
- Module 1.1.3 — ExpressApiScaffold (T-08 to T-10)
- Module 1.1.4 — EmailPasswordAuth (T-11 to T-13) — **execution order: T-11 middleware first, then T-12 routes+controller, then T-13 integration verify**
- Module 1.1.5 — NextAuthSetup (T-14 to T-21)

**Task completion order is fixed:**
T-01 → T-02 → T-03 → T-04 → T-05 → T-06 → T-07 → T-08 → T-09 → T-10 → **T-11 → T-12 → T-13** → T-14 → T-15 → T-16 → T-17 → T-18 → T-19 → T-20 → T-21

Never skip a task. Never reorder tasks. Never mark a task done without running its VERIFY step.

---

## Module 1.1.1 — MonorepoScaffold

### T-01: Initialize Turborepo Monorepo

**IMPLEMENT:**
1. Create root package.json with pnpm workspaces
2. Create pnpm-workspace.yaml declaring apps/* and packages/*
3. Create turbo.json with build, dev, lint, test pipelines
4. Create .gitignore (node_modules, .env, dist, .next, storage/workspaces)
5. Initialize three app directories: apps/web, apps/api, packages/ai-service
6. Initialize two package directories: packages/shared-types, packages/email-templates
7. Create package.json for each app/package with basic dependencies
8. Create tsconfig.json for each app/package with strict mode enabled

**VERIFY:**
```bash
# From monorepo root
pnpm install
pnpm turbo build
pnpm turbo lint
```

**DONE WHEN:**
- [ ] `pnpm install` completes without errors
- [ ] `pnpm turbo build` compiles all packages successfully
- [ ] `pnpm turbo lint` passes with zero errors
- [ ] All tsconfig.json files have "strict": true

### T-02: Create Environment Variables Template

**IMPLEMENT:**
1. Create .env.example at monorepo root
2. Add all 50+ environment variables from DOC1 §1.3
3. Group variables by category with comments
4. Include descriptions for each variable
5. Use placeholder values (e.g., "replace-with-generated-secret")

**VERIFY:**
```bash
# Check file exists and contains all required variables
cat .env.example | grep -c "DATABASE_URL"
cat .env.example | grep -c "JWT_SECRET"
cat .env.example | grep -c "NEXTAUTH_SECRET"
```

**DONE WHEN:**
- [ ] .env.example contains all variables from DOC1 §1.3
- [ ] Each variable has a descriptive comment
- [ ] File is organized by category (Database, Redis, Auth, etc.)


### T-03: Configure Next.js App

**IMPLEMENT:**
1. Create apps/web/next.config.ts with output: standalone
2. Create apps/web/tailwind.config.ts with shadcn/ui theme extension
3. Create apps/web/postcss.config.js with tailwindcss and autoprefixer
4. Create apps/web/tsconfig.json with path aliases (@/ → src/)
5. Add Next.js 15 dependencies to apps/web/package.json
6. Add React 19, NextAuth.js v5, TanStack Query, Zustand, Tailwind CSS

**VERIFY:**
```bash
cd apps/web
pnpm install
pnpm build
```

**DONE WHEN:**
- [ ] Next.js builds successfully
- [ ] Tailwind CSS is configured
- [ ] TypeScript path aliases work (@/ imports)
- [ ] All dependencies install without conflicts

### T-04: Setup Docker Compose

**IMPLEMENT:**
1. Create docker-compose.yml at monorepo root
2. Define 5 services: postgres, redis, api, ai-service, web
3. Add healthcheck directives to postgres and redis (per design.md Docker Compose spec)
4. Set api service `depends_on` with `condition: service_healthy` for postgres and redis
5. Create Dockerfile.dev for apps/api with ts-node-dev hot reload
6. Create Dockerfile.dev for apps/web with Next.js dev mode
7. Create Dockerfile.dev for packages/ai-service
8. Configure service dependencies and port mappings
9. Add volume mounts for hot reload

**VERIFY:**
```bash
docker compose up -d
# Wait ~30s for healthchecks to pass
docker compose ps
# ALL 5 services must show status "Up (healthy)" — NOT "Up" or "starting"
# If any show "unhealthy" or "starting", this task is NOT done

# Verify each service individually:
curl -s http://localhost:4000/health   # api → {"db":"ok","redis":"ok"}
curl -s http://localhost:4001          # ai-service → any 200 response
curl -s http://localhost:3000          # web → HTML response
docker exec $(docker compose ps -q postgres) pg_isready -U webswiftai  # → accepting connections
docker exec $(docker compose ps -q redis) redis-cli ping               # → PONG
```

**DONE WHEN:**
- [ ] `docker compose up -d` starts all 5 services without errors
- [ ] `docker compose ps` shows all 5 services as `(healthy)` — not just "Up"
- [ ] PostgreSQL is accessible on port 5432
- [ ] Redis is accessible on port 6379 and responds to PING with PONG
- [ ] API service is accessible on port 4000
- [ ] AI service is accessible on port 4001
- [ ] Web service is accessible on port 3000
- [ ] Hot reload works for all services

---

## Module 1.1.2 — DatabaseSetup

### T-05: Create Prisma Schema

**IMPLEMENT:**
1. Create apps/api/prisma/schema.prisma
2. Define all 29 models from DOC2 exactly as specified (source: DOC2 §2.2)
3. Define all enums: UserRole, UserStatus, SubscriptionStatus, TransactionStatus, TransactionType, PaymentMethod, PluginStatus, AiProviderType, AiProviderStatus, BuildStatus, BuilderStatus, DomainVerificationStatus, SslStatus, ReferralStatus, ReferralCreditType, ProjectVisibility, CronLogStatus, DataExportStatus
4. Add all indexes from DOC2 §2.3
5. Configure PostgreSQL-specific features: UUID for Project PK, jsonb for conversationHistory/compactedHistory/features, citext extension for email
6. Confirm UserStatus enum is `{ active, suspended, banned }` — NOT `{ active, inactive }`
7. Confirm PlanTemplate uses `@@map("plan_template")` — singular, NOT plural
8. Create apps/api/src/lib/prisma.ts with PrismaClient singleton

**VERIFY:**
```bash
cd apps/api
npx prisma validate
# Must output: "The schema at prisma/schema.prisma is valid"

# Count models — must return exactly 29
grep -c "^model " prisma/schema.prisma

# Confirm UserStatus enum
grep -A5 "enum UserStatus" prisma/schema.prisma
# Must show: active, suspended, banned

# Confirm plan_template table name (singular)
grep '@@map' prisma/schema.prisma | grep plan_template
# Must show: @@map("plan_template")  NOT @@map("plan_templates")
```

**DONE WHEN:**
- [ ] `npx prisma validate` passes with zero errors
- [ ] `grep -c "^model " prisma/schema.prisma` returns 29
- [ ] UserStatus enum contains `{ active, suspended, banned }`
- [ ] PlanTemplate uses `@@map("plan_template")` (singular)
- [ ] UUID primary key used for Project model
- [ ] jsonb columns used for conversationHistory and plan features

### T-06: Create Database Migration

**IMPLEMENT:**
1. Ensure PostgreSQL is running (`docker compose up -d postgres` and wait for healthy)
2. Run `npx prisma migrate dev --name init`
3. Verify migration file created in apps/api/prisma/migrations/
4. Verify all tables created in database

**VERIFY:**
```bash
cd apps/api
npx prisma migrate dev --name init
# Must complete without errors

npx prisma migrate status
# Must show: "All migrations have been applied"

# Count tables in database — must match 29 models
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';"
# Must return >= 29 (may include _prisma_migrations table)
```

**DONE WHEN:**
- [ ] `npx prisma migrate dev --name init` runs without errors
- [ ] Migration file exists in apps/api/prisma/migrations/
- [ ] `npx prisma migrate status` shows all migrations applied
- [ ] All 29 tables exist in the database

### T-07: Create Seed Script

**IMPLEMENT:**
1. Create apps/api/prisma/seed.ts (source: DOC2 §2.4 — use upsert for idempotency)
2. Seed 1 admin user (email: admin@webswiftai.local, password: admin123!, role: admin, status: active, emailVerifiedAt: now())
3. Seed 2 AI providers: OpenAI (isDefault: true), Anthropic (isDefault: false)
4. Seed 1 builder: Default Builder, maxIterations: 20, url from AI_SERVICE_URL env
5. Seed 3 plans: free (slug: free), pro (slug: pro), business (slug: business)
6. Seed 5 templates: blank, landing-page, portfolio, saas-dashboard, ecommerce
7. Seed 10 languages (exact codes from DOC2 §2.4): en (isDefault), es, fr, de, pt, ar (isRtl), zh, ja, ru, id
8. Seed 3 plugins (all status=inactive): stripe, paypal, bank_transfer
9. Seed system settings defaults
10. Add `"prisma": { "seed": "ts-node prisma/seed.ts" }` to apps/api/package.json

**VERIFY:**
```bash
cd apps/api
npx prisma db seed
# Must output: "Seed complete." with no errors

# Verify data with direct psql queries (NOT Prisma Studio):
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT email, role, status, email_verified_at FROM users WHERE role = 'admin';"
# Must return: 1 row, role=admin, status=active, email_verified_at IS NOT NULL

psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT slug FROM plans ORDER BY sort_order;"
# Must return: free, pro, business

psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT slug, status FROM plugins ORDER BY slug;"
# Must return: bank_transfer|inactive, paypal|inactive, stripe|inactive

psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT COUNT(*) FROM languages;"
# Must return: 10

psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT code FROM languages ORDER BY code;"
# Must return: ar, de, en, es, fr, id, ja, pt, ru, zh

psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT max_iterations FROM builders WHERE id = 1;"
# Must return: 20

# Idempotency check — run seed a second time, counts must be identical:
npx prisma db seed
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT COUNT(*) FROM users WHERE role = 'admin';"
# Must still return: 1 (not 2)
```

**DONE WHEN:**
- [ ] `npx prisma db seed` completes without errors and outputs "Seed complete."
- [ ] DB query confirms 1 admin user with role=admin, status=active, emailVerifiedAt set
- [ ] DB query confirms plans: free, pro, business (3 plans)
- [ ] DB query confirms plugins: stripe, paypal, bank_transfer — all status=inactive
- [ ] DB query confirms exactly 10 languages with codes: en, es, fr, de, pt, ar, zh, ja, ru, id
- [ ] DB query confirms builder maxIterations = 20
- [ ] Running seed a second time does NOT create duplicate records

---

## Module 1.1.3 — ExpressApiScaffold

### T-08: Create Express Server Entry Point

**IMPLEMENT:**
1. Create apps/api/src/index.ts
2. Initialize Express app
3. Configure middleware (cors, json, urlencoded)
4. Create HTTP server
5. Add Socket.io placeholder (no implementation yet)
6. Add BullMQ placeholder (no implementation yet)
7. Start server on port 4000
8. Add structured logging with pino

**VERIFY:**
```bash
cd apps/api
pnpm dev
# Server should start on port 4000
curl http://localhost:4000
```

**DONE WHEN:**
- [ ] Server starts on port 4000 without errors
- [ ] Pino logger outputs structured JSON to stdout
- [ ] Server logs "Server started on port 4000"

### T-09: Create Shared Libraries

**IMPLEMENT:**
1. Create apps/api/src/lib/redis.ts with ioredis client singleton
2. Create apps/api/src/lib/jwt.ts with signJwt, verifyJwt, signRefreshToken, verifyRefreshToken
3. Create apps/api/src/lib/logger.ts with pino logger configuration
4. Create apps/api/src/types/dto.ts with UserDto, ProjectDto, PlanDto, SubscriptionDto, Message
5. Create apps/api/src/types/express.d.ts with Express Request augmentation

**VERIFY:**
```bash
cd apps/api
pnpm build
# Check TypeScript compiles without errors
```

**DONE WHEN:**
- [ ] All library files compile without TypeScript errors
- [ ] Redis client connects successfully on server start
- [ ] JWT functions are exported and typed
- [ ] DTOs match Prisma models

### T-10: Create Health Check Endpoint

**IMPLEMENT:**
1. Create apps/api/src/routes/health.routes.ts
2. Implement GET /health endpoint
3. Ping PostgreSQL with `SELECT 1`
4. Ping Redis with `PING`
5. Return 200 with `{ db: "ok", redis: "ok" }` if both healthy
6. Return 503 with `{ db: "error", redis: "ok" }` (or appropriate field) if any service is down
7. Mount health routes in index.ts

**VERIFY (happy path):**
```bash
curl -s http://localhost:4000/health
# Must return HTTP 200: {"db":"ok","redis":"ok"}
```

**VERIFY (postgres down):**
```bash
docker stop $(docker compose ps -q postgres)
curl -s http://localhost:4000/health
# Must return HTTP 503: {"db":"error","redis":"ok"}
docker start $(docker compose ps -q postgres)
# Wait for postgres to be healthy again
sleep 10
curl -s http://localhost:4000/health
# Must return HTTP 200: {"db":"ok","redis":"ok"}
```

**VERIFY (redis down):**
```bash
docker stop $(docker compose ps -q redis)
curl -s http://localhost:4000/health
# Must return HTTP 503: {"db":"ok","redis":"error"}
docker start $(docker compose ps -q redis)
sleep 5
curl -s http://localhost:4000/health
# Must return HTTP 200: {"db":"ok","redis":"ok"}
```

**DONE WHEN:**
- [ ] GET /health returns HTTP 200 with `{"db":"ok","redis":"ok"}` when both services are up
- [ ] GET /health returns HTTP 503 with `{"db":"error","redis":"ok"}` when postgres is stopped
- [ ] GET /health returns HTTP 503 with `{"db":"ok","redis":"error"}` when redis is stopped
- [ ] After restarting stopped service, health returns to 200

---

## Module 1.1.4 — EmailPasswordAuth

### T-11: Create Auth Middleware

**Module:** 1.1.4
**Depends on:** T-09 (jwt.ts must exist before middleware can import it)

**IMPLEMENT:**
1. Create apps/api/src/middleware/auth.middleware.ts
2. Extract JWT from `Authorization: Bearer <token>` header
3. Verify JWT signature using `jwt.verifyJwt()` from lib/jwt.ts
4. Load user from database by JWT payload.sub (user ID)
5. Attach user to `req.user`
6. Return 401 with `{ error: { code: "auth/unauthorized" } }` if token is missing, invalid, or expired
7. Export the middleware function as default export

**VERIFY:**
```bash
# Middleware file must exist and compile before routes import it
cd apps/api
pnpm build
# Must compile without errors

# Verify the file exists at the correct path
ls apps/api/src/middleware/auth.middleware.ts
```

**DONE WHEN:**
- [ ] `apps/api/src/middleware/auth.middleware.ts` exists
- [ ] File compiles without TypeScript errors
- [ ] Middleware imports `verifyJwt` from `../lib/jwt`
- [ ] Middleware attaches user to `req.user` on success
- [ ] Middleware returns 401 for missing/invalid/expired token

---

### T-12: Create Auth Routes, Controller, and Password Hashing

**Module:** 1.1.4
**Depends on:** T-11 (auth.middleware.ts must exist before routes import it)

**IMPLEMENT:**
1. Add bcrypt dependency to apps/api/package.json
2. Create apps/api/src/controllers/auth.controller.ts with all 5 handlers:
   - `register`: validate input → check email uniqueness → **bcrypt.hash(password, 12)** → create user → sign JWT + refreshToken → return 201
   - `login`: find user by email → **bcrypt.compare(password, user.password)** → check status → sign JWT + refreshToken → return 200
   - `refresh`: verify refreshToken → check Redis blacklist → sign new JWT + refreshToken → blacklist old refreshToken → return 200
   - `logout`: validate JWT → add refreshToken to Redis blacklist → return 200
   - `me`: load user with plan relation → return 200
3. Create apps/api/src/routes/auth.routes.ts:
   - Import `authMiddleware` from `../middleware/auth.middleware`
   - POST /register → register handler (no auth)
   - POST /login → login handler (no auth)
   - POST /refresh → refresh handler (no auth)
   - POST /logout → authMiddleware → logout handler
   - GET /me → authMiddleware → me handler
4. Mount auth routes in index.ts at `/api/v1/auth`

**VERIFY (happy path — register):**
```bash
curl -s -X POST http://localhost:4000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"Password123!"}'
# Must return 201 with { data: { user, token, refreshToken } }

# Verify bcrypt hash in DB — must start with $2b$12$
psql -h localhost -U webswiftai -d webswiftai_dev \
  -c "SELECT email, status, LEFT(password, 7) as hash_prefix FROM users WHERE email = 'test@example.com';"
# hash_prefix must be: $2b$12$
```

**VERIFY (error — duplicate email):**
```bash
# Run same register curl again
# Must return 422 with error.code = "auth/email_taken"
```

**VERIFY (error — weak password):**
```bash
curl -s -X POST http://localhost:4000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test2@example.com","password":"123"}'
# Must return 422 with error.code = "auth/weak_password"
```

**VERIFY (happy path — login):**
```bash
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Password123!"}'
# Must return 200 with { data: { user, token, refreshToken } }
# Save token and refreshToken for T-13 and T-14 verify steps
```

**VERIFY (error — wrong password):**
```bash
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"WrongPassword"}'
# Must return 401 with error.code = "auth/invalid_credentials"
```

**VERIFY (error — non-existent email):**
```bash
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"nobody@example.com","password":"Password123!"}'
# Must return 401 with error.code = "auth/invalid_credentials"
# Must NOT return a different error code that reveals whether email exists
```

**DONE WHEN:**
- [ ] bcrypt is installed and passwords hashed with cost factor 12
- [ ] DB password field starts with `$2b$12$` (confirmed via psql query)
- [ ] POST /register returns 201 with user + token + refreshToken
- [ ] POST /register returns 422 `auth/email_taken` for duplicate email
- [ ] POST /register returns 422 `auth/weak_password` for password < 8 chars
- [ ] POST /login returns 200 with user + token + refreshToken for valid credentials
- [ ] POST /login returns 401 `auth/invalid_credentials` for wrong password
- [ ] POST /login returns 401 `auth/invalid_credentials` for unknown email (same code — no email enumeration)
- [ ] /me and /logout routes import and apply authMiddleware

---

### T-13: Verify Auth Middleware Integration

**Module:** 1.1.4
**Depends on:** T-12 (routes must be mounted before middleware can be tested end-to-end)

**IMPLEMENT:**
No new files. This task verifies that auth.middleware.ts (created in T-11) correctly protects the routes created in T-12.

**VERIFY (refresh token rotation):**
```bash
# Use refreshToken from T-12 login verify
curl -s -X POST http://localhost:4000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"[REFRESH_TOKEN_FROM_T12]"}'
# Must return 200 with { data: { token, refreshToken } }

# Old refreshToken must now be invalidated
curl -s -X POST http://localhost:4000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"[OLD_REFRESH_TOKEN]"}'
# Must return 401 with error.code = "auth/invalid_refresh_token"
```

**VERIFY (me endpoint — authenticated):**
```bash
curl -s http://localhost:4000/api/v1/auth/me \
  -H "Authorization: Bearer [TOKEN_FROM_T12]"
# Must return 200 with { data: { user: { id, name, email, role, status } } }
```

**VERIFY (me endpoint — no token):**
```bash
curl -s http://localhost:4000/api/v1/auth/me
# Must return 401
```

**VERIFY (me endpoint — invalid token):**
```bash
curl -s http://localhost:4000/api/v1/auth/me \
  -H "Authorization: Bearer invalidtoken"
# Must return 401
```

**VERIFY (logout invalidates refresh token):**
```bash
curl -s -X POST http://localhost:4000/api/v1/auth/logout \
  -H "Authorization: Bearer [TOKEN_FROM_T12]" \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"[REFRESH_TOKEN_FROM_T12]"}'
# Must return 200

# After logout, refresh must fail
curl -s -X POST http://localhost:4000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"[REFRESH_TOKEN_FROM_T12]"}'
# Must return 401
```

**DONE WHEN:**
- [ ] POST /refresh returns new token pair and invalidates old refreshToken
- [ ] GET /me returns 200 with user data when valid JWT provided
- [ ] GET /me returns 401 with no Authorization header
- [ ] GET /me returns 401 with malformed/invalid token
- [ ] POST /logout returns 200 and subsequent refresh with same token returns 401

---

## Module 1.1.5 — NextAuthSetup

### T-14: Configure NextAuth.js

**IMPLEMENT:**
1. Create apps/web/lib/auth.ts with NextAuth.js v5 config
2. Add credentials provider that calls POST /api/v1/auth/login
3. Add Google OAuth provider (placeholder, not functional yet)
4. Configure session strategy: jwt
5. Configure JWT callback to include user data
6. Create apps/web/app/api/auth/[...nextauth]/route.ts
7. Export GET and POST handlers

**VERIFY:**
```bash
cd apps/web
pnpm dev
# Navigate to http://localhost:3000/api/auth/signin
# Should see NextAuth sign-in page
```

**DONE WHEN:**
- [ ] NextAuth.js is configured
- [ ] Credentials provider calls Express API
- [ ] JWT session strategy is enabled
- [ ] /api/auth/signin page renders

### T-15: Create API Client

**IMPLEMENT:**
1. Create apps/web/lib/api-client.ts
2. Implement typed fetch wrapper
3. Get session token from NextAuth
4. Inject JWT as Authorization: Bearer <token> header
5. Handle 401 responses by redirecting to /login?expired=true
6. Export apiClient with get, post, put, delete methods

**VERIFY:**
```typescript
// Test in a Next.js component
import { apiClient } from '@/lib/api-client';

const user = await apiClient.get('/auth/me');
console.log(user);
```

**DONE WHEN:**
- [ ] API client injects JWT automatically
- [ ] API client handles 401 by redirecting to login
- [ ] API client is fully typed with TypeScript

### T-16: Create Root Layout and Global CSS

**IMPLEMENT:**
1. Create apps/web/app/layout.tsx
2. Add SessionProvider from next-auth/react
3. Add QueryClientProvider from @tanstack/react-query
4. Add ThemeProvider for dark mode
5. Create apps/web/app/globals.css
6. Add all CSS custom properties from DOC13 §1
7. Add Tailwind directives (@tailwind base, components, utilities)
8. Configure Inter and JetBrains Mono fonts

**VERIFY:**
```bash
cd apps/web
pnpm dev
# Navigate to http://localhost:3000
# Check browser DevTools for CSS custom properties
```

**DONE WHEN:**
- [ ] Root layout renders without errors
- [ ] All providers are configured (SessionProvider, QueryClientProvider, ThemeProvider)
- [ ] CSS custom properties are defined — verify in DevTools: `--bg-canvas` and `--brand-primary` are present under `:root`
- [ ] Fonts load correctly (Inter and JetBrains Mono)
- [ ] System dark mode works automatically: set OS to dark mode → page switches to dark theme without any manual toggle (the `@media (prefers-color-scheme: dark)` block is active)
- [ ] Manual toggle works: ThemeProvider adds `class="dark"` to `<html>` → dark tokens apply

### T-17: Create shadcn/ui Components

**IMPLEMENT:**
1. Create apps/web/components/ui/button.tsx
2. Create apps/web/components/ui/input.tsx
3. Create apps/web/components/ui/card.tsx
4. Create apps/web/components/ui/toast.tsx
5. Create apps/web/components/ui/separator.tsx
6. Follow DOC13 §4 component specifications exactly
7. Use CSS custom properties for all colors

**VERIFY:**
```bash
cd apps/web
pnpm build
# Check TypeScript compiles without errors
```

**DONE WHEN:**
- [ ] All 5 components are created
- [ ] Components use CSS custom properties
- [ ] Components match DOC13 specifications
- [ ] TypeScript compiles without errors

### T-18: Create Login Page

**IMPLEMENT:**
1. Create apps/web/app/(auth)/layout.tsx (centered card layout)
2. Create apps/web/app/(auth)/login/page.tsx
3. Implement email/password form
4. Add "Sign in" button that calls NextAuth signIn('credentials')
5. Add "Continue with Google" button (placeholder)
6. Add "Forgot password?" link (placeholder)
7. Add "Don't have an account? Create one" link to /register
8. Add session expired banner (shown when ?expired=true)
9. Follow Stitch design: login_page/

**VERIFY:**
```bash
cd apps/web
pnpm dev
# Navigate to http://localhost:3000/login
# Test login with admin@webswiftai.local / admin123!
```

**DONE WHEN:**
- [ ] Login page renders correctly
- [ ] Form submits to NextAuth
- [ ] Valid credentials redirect to /dashboard
- [ ] Invalid credentials show error message
- [ ] Session expired banner shows when ?expired=true
- [ ] Design matches Stitch login_page/

### T-19: Create Register Page

**IMPLEMENT:**
1. Create apps/web/app/(auth)/register/page.tsx
2. Implement registration form (name, email, password, referral code)
3. Add "Create account" button that calls POST /api/v1/auth/register
4. Add "Continue with Google" button (placeholder)
5. Add "Already have an account? Sign in" link to /login
6. Show inline error messages for validation failures
7. Follow Stitch design: register_page/

**VERIFY:**
```bash
cd apps/web
pnpm dev
# Navigate to http://localhost:3000/register
# Test registration with new email
```

**DONE WHEN:**
- [ ] Register page renders correctly
- [ ] Form submits to Express API
- [ ] Successful registration redirects to /dashboard
- [ ] Email already exists shows error message
- [ ] Weak password shows error message
- [ ] Design matches Stitch register_page/

### T-20: Create Dashboard Layout

**IMPLEMENT:**
1. Create apps/web/app/dashboard/layout.tsx
2. Create apps/web/components/shared/Sidebar.tsx
3. Create apps/web/components/shared/Topbar.tsx
4. Add navigation links: Projects, Billing, Referral, Settings
5. Add user info section in sidebar (avatar, name, plan badge)
6. Add notification bell in topbar (placeholder)
7. Add user menu dropdown in topbar (Profile, Settings, Sign out)
8. Protect route with NextAuth session check
9. Follow DOC13 §5.1 Dashboard Shell specification

**VERIFY:**
```bash
cd apps/web
pnpm dev
# Navigate to http://localhost:3000/dashboard
# Should see sidebar and topbar
```

**DONE WHEN:**
- [ ] Dashboard layout renders correctly
- [ ] Sidebar shows navigation links
- [ ] Topbar shows user avatar and menu
- [ ] Unauthenticated users redirect to /login
- [ ] Design matches DOC13 §5.1

### T-21: Create Dashboard Home Page

**IMPLEMENT:**
1. Create apps/web/app/dashboard/page.tsx
2. Add placeholder content: "Dashboard home - coming in Sprint 4"
3. Verify authenticated user can access page
4. Verify unauthenticated user redirects to /login

**VERIFY:**
```bash
cd apps/web
pnpm dev
# Navigate to http://localhost:3000/dashboard
# Should see placeholder content
```

**DONE WHEN:**
- [ ] Dashboard home page renders
- [ ] Page is protected by authentication
- [ ] Placeholder content is visible

---

## OUT OF SCOPE — Do Not Implement

The following are explicitly excluded from Sprint 1. If any of these appear in code, revert them.

- Email sending of any kind (SMTP, Resend) — Sprint 2
- Email verification endpoint or flow — Sprint 2
- Forgot password / reset password — Sprint 2
- Google OAuth callback — Sprint 2
- User profile / avatar upload — Sprint 2
- Any admin page — Sprint 2
- Any billing page — Sprint 3
- Socket.io events beyond basic server setup — Sprint 4
- BullMQ job handlers — Sprint 6
- The AI service doing anything beyond starting up — Sprint 4

### Sprint 2 Features
- Email verification flow (Module 1.2.1)
- Forgot password / reset password (Module 1.2.1)
- Google OAuth implementation (Module 1.2.2)
- User profile editing (Module 1.2.3)
- Avatar upload (Module 1.2.3)
- AI settings page (Module 1.2.3)
- Admin panel (Modules 1.2.4-1.2.8)

### Sprint 3 Features
- Plans management (Module 1.3.1)
- Plugin system (Module 1.3.2)
- Stripe payments (Module 1.3.3)
- PayPal payments (Module 1.3.4)
- Bank transfer payments (Module 1.3.5)
- Build credit system (Module 1.3.6)

### Sprint 4 Features
- Projects CRUD (Module 1.4.1)
- Socket.io implementation (Module 1.4.2)
- File manager (Module 1.4.3)
- AI orchestration service (Modules 1.4.4-1.4.9)
- Chat UI (Module 1.4.10)
- Admin AI config (Module 1.4.11)

### Sprint 5 Features
- Preview system (Module 1.5.1)
- Publishing system (Module 1.5.2)
- Custom domains (Module 1.5.3)

### Sprint 6 Features
- Referral system (Module 1.6.1)
- Email templates (Module 1.6.2)
- In-app notifications (Module 1.6.3)
- GDPR compliance (Module 1.6.4)
- Multi-language (Module 1.6.5)
- Landing page (Module 1.6.6)
- Background jobs (Module 1.6.7)

## Code Integrity Rule

Every task must be verified to NOT break previously passing tasks. After completing each task, re-run all previous verify steps. If a previous verify step fails, fix the regression before proceeding.

Task completion order is fixed: T-01 → T-02 → T-03 → T-04 → T-05 → T-06 → T-07 → T-08 → T-09 → T-10 → T-11 → T-12 → T-13 → T-14 → T-15 → T-16 → T-17 → T-18 → T-19 → T-20 → T-21

Never skip a task. Never reorder tasks. Never mark a task done without running its VERIFY step and getting the expected output.
