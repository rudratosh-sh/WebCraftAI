# Requirements Document — Sprint 1: Foundation

## Introduction

Sprint 1 establishes the foundational infrastructure for the WebSwiftAI platform. This sprint delivers a fully functional monorepo with three services (Next.js web app, Express API, AI orchestration service), a complete database schema with 29 models, and end-to-end email/password authentication. The deliverable is a working system where users can register, log in, and access a protected dashboard.

This sprint contains exactly 5 modules:
- 1.1.1 — MonorepoScaffold
- 1.1.2 — DatabaseSetup
- 1.1.3 — ExpressApiScaffold
- 1.1.4 — EmailPasswordAuth
- 1.1.5 — NextAuthSetup

## Glossary

- **Monorepo**: A single repository containing multiple applications and shared packages managed by Turborepo and pnpm workspaces
- **Express_API**: The backend REST API service running on port 4000, handling all business logic
- **Next_App**: The frontend Next.js 15 application running on port 3000, serving all user-facing pages
- **AI_Service**: The AI orchestration service running on port 4001, managing AI-powered website generation
- **Prisma_Schema**: The database schema definition file that generates TypeScript types and database migrations
- **JWT**: JSON Web Token used for stateless authentication between client and API
- **NextAuth**: Authentication library for Next.js that manages session state and OAuth providers
- **Docker_Compose**: Container orchestration tool that runs all services (postgres, redis, api, ai-service, web) in development
- **Turborepo**: Monorepo build system that manages task pipelines across multiple packages
- **shadcn/ui**: Component library built on Radix UI and Tailwind CSS, providing accessible UI primitives

## Requirements

### Requirement 1: Monorepo Infrastructure

**User Story:** As a developer, I want a fully configured monorepo with all services, so that I can start building features immediately without infrastructure setup.

#### Acceptance Criteria

1. THE Monorepo SHALL contain three applications: apps/web (Next.js 15), apps/api (Express), packages/ai-service (Express)
2. THE Monorepo SHALL contain two shared packages: packages/shared-types, packages/email-templates
3. WHEN a developer runs `pnpm install` from the monorepo root, THE Monorepo SHALL install all workspace dependencies without errors
4. WHEN a developer runs `pnpm turbo build`, THE Monorepo SHALL compile all TypeScript packages without errors
5. WHEN a developer runs `pnpm turbo lint`, THE Monorepo SHALL pass ESLint validation across all packages with zero errors
6. THE Monorepo SHALL enforce TypeScript strict mode in all tsconfig.json files
7. THE Monorepo SHALL provide a .env.example file containing all 50+ environment variables from DOC1 §1.3 with descriptions
8. WHEN a developer runs `docker compose up`, THE Docker_Compose SHALL start 5 services (postgres, redis, api, ai-service, web) without errors
9. THE Monorepo SHALL ignore node_modules, .env, dist, .next, and storage/workspaces in version control

### Requirement 2: Database Schema and Migrations

**User Story:** As a developer, I want a complete database schema with all 29 models, so that I can build features on a stable data foundation.

#### Acceptance Criteria

1. THE Prisma_Schema SHALL define all 29 models from DOC2 (SystemSetting, Language, AuditLog, CronLog, SentryPendingReport, User, UserAiSettings, UserConsent, DataExportRequest, AccountDeletionRequest, Plan, Subscription, Transaction, Plugin, AiProvider, Builder, BuildCreditUsage, Project, ProjectFile, ProjectShare, Template, PlanTemplate, ReferralCode, Referral, ReferralCreditTransaction, UserNotification, LandingSection, LandingContent, LandingItem)
2. WHEN a developer runs `npx prisma migrate dev`, THE Prisma_Schema SHALL generate a migration and create all tables in PostgreSQL without errors
3. WHEN a developer runs `npx prisma db seed`, THE Prisma_Schema SHALL populate the database with: 1 admin user, 2 AI providers (OpenAI, Anthropic), 1 builder (maxIterations=20), 3 plans (free, pro, business), 5 templates, 10 languages (en, es, fr, de, pt, ar, zh, ja, ru, id), 3 plugin records (stripe, paypal, bank_transfer — all status=inactive), and system settings defaults
4. WHEN a developer runs `npx prisma validate`, THE Prisma_Schema SHALL pass validation with zero schema errors
5. THE Prisma_Schema SHALL use PostgreSQL-specific features: UUID primary keys for projects, jsonb columns for conversation_history and plan features, citext extension for case-insensitive email lookups
6. THE Prisma_Schema SHALL define all indexes specified in DOC2 §2.3 for optimal query performance

### Requirement 3: Express API Server Infrastructure

**User Story:** As a developer, I want a bootstrapped Express API server with core infrastructure, so that I can add business logic routes without setting up logging, database connections, or Redis.

#### Acceptance Criteria

1. WHEN the Express_API starts, THE Express_API SHALL listen on port 4000 and log "Server started on port 4000" to stdout
2. WHEN a client sends GET /health, THE Express_API SHALL return 200 with JSON body { db: "ok", redis: "ok" } if both connections are healthy
3. WHEN a client sends GET /health and the database is unreachable, THE Express_API SHALL return 503 with JSON body { db: "error", redis: "ok" }
4. THE Express_API SHALL use pino for structured JSON logging to stdout
5. THE Express_API SHALL establish a Redis connection on startup using ioredis
6. THE Express_API SHALL establish a Prisma database connection on startup
7. THE Express_API SHALL provide jwt.ts library functions: signJwt, verifyJwt, signRefreshToken, verifyRefreshToken
8. THE Express_API SHALL define TypeScript types for UserDto, ProjectDto, PlanDto, SubscriptionDto, Message in types/dto.ts
9. THE Express_API SHALL augment the Express Request type to include req.user and req.io properties

### Requirement 4: Email/Password Authentication API

**User Story:** As a user, I want to register with email and password, so that I can create an account and log in to the platform.

#### Acceptance Criteria

1. WHEN a client sends POST /api/v1/auth/register with { name, email, password }, THE Express_API SHALL create a user record with bcrypt-hashed password and return 201 with { data: { user: UserDto, token, refreshToken } }
2. WHEN a client sends POST /api/v1/auth/register with an email that already exists, THE Express_API SHALL return 422 with error code "auth/email_taken"
3. WHEN a client sends POST /api/v1/auth/register with a password shorter than 8 characters, THE Express_API SHALL return 422 with error code "auth/weak_password"
4. WHEN a client sends POST /api/v1/auth/login with valid { email, password }, THE Express_API SHALL return 200 with { data: { user: UserDto, token, refreshToken } }
5. WHEN a client sends POST /api/v1/auth/login with invalid credentials, THE Express_API SHALL return 401 with error code "auth/invalid_credentials"
6. WHEN a client sends POST /api/v1/auth/refresh with a valid refreshToken, THE Express_API SHALL return 200 with a new { token, refreshToken } pair
7. WHEN a client sends POST /api/v1/auth/refresh with an expired or invalid refreshToken, THE Express_API SHALL return 401 with error code "auth/invalid_refresh_token"
8. WHEN a client sends POST /api/v1/auth/logout with a valid JWT, THE Express_API SHALL invalidate the refresh token and return 200
9. WHEN a client sends GET /api/v1/auth/me with a valid JWT Bearer token, THE Express_API SHALL return 200 with { data: { user: UserDto } }
10. WHEN a client sends GET /api/v1/auth/me with no token or an expired token, THE Express_API SHALL return 401
11. THE Express_API SHALL provide auth.middleware.ts that validates JWT Bearer tokens and attaches the user to req.user
12. FOR ALL password storage, THE Express_API SHALL use bcrypt with cost factor 12 (verify: password field in DB starts with $2b$12$)

### Requirement 5: Next.js Authentication UI

**User Story:** As a user, I want to log in and register through a web interface, so that I can access my dashboard without using API tools.

#### Acceptance Criteria

1. WHEN a user navigates to /login, THE Next_App SHALL display an email/password login form with a "Sign in" button
2. WHEN a user submits valid credentials on /login, THE Next_App SHALL call POST /api/v1/auth/login via the Express_API and redirect to /dashboard on success
3. WHEN a user submits invalid credentials on /login, THE Next_App SHALL display an inline error message "Invalid email or password"
4. WHEN a user navigates to /register, THE Next_App SHALL display a registration form with fields: name, email, password, referral code (optional)
5. WHEN a user submits the registration form with valid data, THE Next_App SHALL call POST /api/v1/auth/register and redirect to /dashboard on success
6. WHEN a user submits the registration form with an email that already exists, THE Next_App SHALL display an inline error message "This email is already registered"
7. WHEN an unauthenticated user navigates to /dashboard, THE Next_App SHALL redirect to /login
8. WHEN an authenticated user navigates to /dashboard, THE Next_App SHALL display the dashboard layout with sidebar and topbar
9. THE Next_App SHALL store the JWT access token in the NextAuth session
10. THE Next_App SHALL provide api-client.ts that automatically injects the JWT Bearer token into all API requests
11. WHEN a user's session expires (401 response from API), THE Next_App SHALL redirect to /login?expired=true and display a session expired banner
12. THE Next_App SHALL provide a root layout with SessionProvider, QueryClientProvider, and ThemeProvider
13. THE Next_App SHALL provide globals.css with all CSS custom properties from DOC13 §1 (color system, typography, spacing, shadows)
14. THE Next_App SHALL provide shadcn/ui components: Button, Input, Card, Toast, Separator

### Requirement 6: Dashboard Shell

**User Story:** As an authenticated user, I want to see a dashboard with navigation, so that I can access different sections of the platform.

#### Acceptance Criteria

1. WHEN an authenticated user navigates to /dashboard, THE Next_App SHALL display a sidebar with navigation links: Projects, Billing, Referral, Settings
2. THE Next_App SHALL display a topbar with: notification bell icon, user avatar, user menu dropdown
3. WHEN a user clicks the user avatar in the topbar, THE Next_App SHALL display a dropdown menu with: Profile, Settings, Sign out
4. WHEN a user clicks "Sign out" in the user menu, THE Next_App SHALL call POST /api/v1/auth/logout and redirect to /login
5. THE Next_App SHALL display the user's current plan name in the sidebar (e.g., "Free Plan" or "Pro Plan")
6. THE Next_App SHALL apply the dashboard layout (sidebar + topbar) to all routes under /dashboard/*

## Out of Scope (Sprint 2+)

The following features are explicitly NOT included in Sprint 1:

- Email verification flow (Sprint 2 — Module 1.2.1)
- Forgot password / reset password (Sprint 2 — Module 1.2.1)
- Google OAuth (Sprint 2 — Module 1.2.2)
- User profile editing (Sprint 2 — Module 1.2.3)
- Avatar upload (Sprint 2 — Module 1.2.3)
- AI settings page (Sprint 2 — Module 1.2.3)
- Admin panel (Sprint 2 — Modules 1.2.4-1.2.8)
- Plans and billing (Sprint 3)
- Projects and builder (Sprint 4)
- Publishing and domains (Sprint 5)
- Referrals, notifications, GDPR (Sprint 6)
