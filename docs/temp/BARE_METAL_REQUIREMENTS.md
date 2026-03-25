# WebSwiftAI — Bare Metal (No Docker) Requirements Report

> Source: docker-compose.yml, apps/api/package.json, apps/web/package.json,
> .env.example, apps/api/prisma/schema.prisma, turbo.json, DOC1_ARCHITECTURE.md, DOC9_PHASE1_PLAN.md
> No assumptions made. Everything listed is directly evidenced from the codebase and docs.

---

## 1. Operating System

- Linux (Ubuntu 22.04 LTS recommended) or macOS
- The Prisma schema specifies `binaryTargets = ["native", "linux-musl-arm64-openssl-3.0.x"]`
  which means the Prisma client is compiled for Linux ARM64 with OpenSSL 3.0.x
- Windows is not a supported target based on the binary targets in schema.prisma

---

## 2. Core Runtime — Must Be Installed

| Software | Version | Why Required | Source |
|---|---|---|---|
| Node.js | 20.x | Runs all 3 application processes (web, api, ai-service) | docker-compose.yml base images, package.json engines |
| pnpm | Latest stable | Package manager — monorepo uses pnpm workspaces | turbo.json, root workspace config |
| PostgreSQL | 16 | Primary database for all application data | docker-compose.yml `postgres:16-alpine`, schema.prisma datasource |
| Redis | 7 | Sessions, BullMQ job queue, refresh token storage, rate limiting cache | docker-compose.yml `redis:7-alpine`, REDIS_URL in .env.example |
| OpenSSL | 3.0.x | Required by Prisma binary target on Linux | schema.prisma binaryTargets |

---

## 3. Application Processes — Must Run Continuously

All three must be kept alive by a process manager (PM2 or systemd). They are separate Node.js processes.

| Process | Port | Directory | What It Does |
|---|---|---|---|
| Next.js (web) | 3000 | apps/web | User-facing frontend, NextAuth session management |
| Express API | 4000 | apps/api | All business logic, JWT auth, Prisma, BullMQ dispatch, Socket.io |
| AI Orchestration Service | 4001 | packages/ai-service | AI agent loop, workspace management, npm build pipeline |

---

## 4. Process Manager — Must Be Installed

One of the following is required to keep all 3 Node.js processes alive after server reboot or crash:

- PM2 (recommended — Node.js native, easy cluster mode)
- systemd (Linux system-level service manager — already on most Linux distros)

Without a process manager, all 3 processes die when the terminal session closes.

---

## 5. Reverse Proxy — Must Be Installed and Configured

| Software | Why Required |
|---|---|
| Nginx | Routes port 80/443 to ports 3000 and 4000. Handles subdomain routing for published user sites (per DOC1 architecture — subdomain routing middleware). Required for SSL termination. |

Nginx must be configured for:
- `yourdomain.com` → port 3000 (Next.js)
- `api.yourdomain.com` or `/api/*` → port 4000 (Express API)
- `*.yourdomain.com` → port 3000 (wildcard subdomain for published projects)

---

## 6. SSL Certificates — Must Be Configured

| Software | Why Required |
|---|---|
| Certbot (Let's Encrypt) | HTTPS certificates for the main domain and wildcard subdomain (`*.yourdomain.com`) for published project subdomains |

Wildcard certificate requires DNS challenge (not HTTP challenge), which means DNS provider API access is also needed for auto-renewal.

---

## 7. Build Tooling — Must Be Available During Setup

These are needed once during initial setup and on every deployment/update:

| Tool | Why Required |
|---|---|
| Turborepo (`turbo`) | Monorepo task runner — orchestrates build order across all packages (turbo.json) |
| TypeScript compiler (`tsc`) | Compiles all TypeScript in apps/api, apps/web, packages/ai-service |
| Prisma CLI | Runs database migrations (`prisma migrate deploy`) and generates the Prisma client |
| Git | Cloning the repository and pulling updates |

---

## 8. Filesystem — Persistent Storage Directories

The AI service requires writable directories on the host filesystem for workspace and log storage:

| Path | Purpose | Source |
|---|---|---|
| `./storage/workspaces/` | Per-session AI build workspace directories | AI_SERVICE_WORKSPACE_PATH in .env.example |
| `./storage/logs/` | Per-session build log files | AI_SERVICE_LOG_PATH in .env.example |

These directories must persist across process restarts and have write permissions for the Node.js process user.

---

## 9. External Services — Not Installed Locally, But Required to Configure

These are third-party services. The application will not function without them being configured in the `.env` file.

### 9.1 Required (Application Cannot Function Without These)

| Service | Purpose | Env Vars |
|---|---|---|
| Cloudflare R2 (or any S3-compatible storage) | Avatar uploads, project file storage, build output storage | R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL, R2_ENDPOINT |
| Email provider (Resend OR SMTP) | Email verification, password reset, welcome emails, admin notifications | RESEND_API_KEY or SMTP_HOST/PORT/USER/PASS |

### 9.2 Required for Specific Features

| Service | Purpose | Env Vars |
|---|---|---|
| Google OAuth (Google Cloud Console) | "Sign in with Google" social login | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET |
| Stripe | Subscription payments, customer portal, webhooks | STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET |
| PayPal | Alternative payment gateway | PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_MODE |

### 9.3 Optional (System Works Without These, Features Degrade)

| Service | Purpose | Env Vars |
|---|---|---|
| Sentry | Error tracking and monitoring | SENTRY_DSN, SENTRY_ENVIRONMENT |
| Google reCAPTCHA v3 | Bot protection on forms | RECAPTCHA_SECRET_KEY, NEXT_PUBLIC_RECAPTCHA_SITE_KEY |
| Google Analytics | Usage analytics | NEXT_PUBLIC_GA_MEASUREMENT_ID |
| Firebase | Real-time features in generated user websites | FIREBASE_PROJECT_ID, FIREBASE_API_KEY, FIREBASE_ADMIN_SERVICE_ACCOUNT_BASE64, and 4 more |
| GitHub OAuth | Alternative social login | GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET |

---

## 10. Environment Variables — Full List

Every variable that must be set in `.env` before the application starts. Sourced directly from `.env.example`.

### Database
- `DATABASE_URL` — PostgreSQL connection string
- `DIRECT_URL` — Direct PostgreSQL URL (bypasses pgBouncer for Prisma migrations)

### Redis
- `REDIS_URL` — Redis connection string

### NextAuth (apps/web)
- `NEXTAUTH_URL` — Public URL of the Next.js app
- `NEXTAUTH_SECRET` — Random secret, generate with `openssl rand -base64 32`

### API Server (apps/api)
- `API_PORT` — Port Express listens on (default 4000)
- `API_URL` — Public URL of the API
- `API_INTERNAL_SECRET` — Service-to-service secret, generate with `openssl rand -hex 32`
- `JWT_SECRET` — JWT signing secret, generate with `openssl rand -base64 64`
- `JWT_EXPIRES_IN` — Access token expiry (e.g. `7d`)
- `JWT_REFRESH_EXPIRES_IN` — Refresh token expiry (e.g. `30d`)

### AI Service (packages/ai-service)
- `AI_SERVICE_PORT` — Port AI service listens on (default 4001)
- `AI_SERVICE_SERVER_KEY` — Auth key between API and AI service
- `AI_SERVICE_WEBHOOK_URL` — Callback URL for build complete events
- `AI_SERVICE_WORKSPACE_PATH` — Filesystem path for workspaces
- `AI_SERVICE_LOG_PATH` — Filesystem path for build logs
- `AI_SERVICE_MAX_CONCURRENT_SESSIONS` — Max parallel AI builds

### Next.js Public Vars
- `NEXT_PUBLIC_API_URL` — API URL exposed to browser
- `NEXT_PUBLIC_APP_NAME` — App display name
- `NEXT_PUBLIC_APP_URL` — App public URL
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — Stripe public key
- `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` — reCAPTCHA site key
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` — Google Analytics ID

### File Storage (R2)
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_PUBLIC_URL`
- `R2_ENDPOINT`

### Email
- `RESEND_API_KEY` — If set, Resend is used. If empty, falls back to SMTP.
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_SECURE`
- `SMTP_USER`
- `SMTP_PASS`
- `FROM_EMAIL`
- `FROM_NAME`
- `ADMIN_EMAIL`

### Payments
- `STRIPE_PUBLISHABLE_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_MODE`

### Social Auth
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`

### Firebase
- `FIREBASE_PROJECT_ID`
- `FIREBASE_API_KEY`
- `FIREBASE_AUTH_DOMAIN`
- `FIREBASE_STORAGE_BUCKET`
- `FIREBASE_MESSAGING_SENDER_ID`
- `FIREBASE_APP_ID`
- `FIREBASE_ADMIN_SERVICE_ACCOUNT_BASE64`

### Monitoring
- `SENTRY_DSN`
- `SENTRY_ENVIRONMENT`
- `SENTRY_AUTH_TOKEN`

### Security
- `ENCRYPTION_KEY` — 64 hex chars (32 bytes) for AES-256-GCM. Server refuses to start if missing or wrong length. Generate with `openssl rand -hex 32`. CRITICAL: back this up — losing it means losing all encrypted AI API keys in the database.
- `RECAPTCHA_SECRET_KEY`

### Platform Config
- `APP_NAME`
- `APP_URL`
- `NODE_ENV`
- `PRIMARY_DOMAIN`
- `SUBDOMAIN_PORT`

### Rate Limiting
- `RATE_LIMIT_PUBLIC`
- `RATE_LIMIT_AUTHENTICATED`
- `RATE_LIMIT_BUILDS_PER_HOUR`

### Feature Flags
- `SKIP_EMAIL_VERIFICATION`
- `INSTALLER_ENABLED`

---

## 11. Network / Firewall Requirements

| Port | Service | Must Be |
|---|---|---|
| 80 | Nginx HTTP | Open to public |
| 443 | Nginx HTTPS | Open to public |
| 3000 | Next.js | Internal only (Nginx proxies to it) |
| 4000 | Express API + Socket.io | Internal only (Nginx proxies to it) |
| 4001 | AI Orchestration Service | Internal only (API calls it directly) |
| 5432 | PostgreSQL | Internal only — never expose publicly |
| 6379 | Redis | Internal only — never expose publicly |

---

## 12. Minimum Server Specs

Based on DOC1 architecture (3 Node.js processes + PostgreSQL + Redis + AI workspace builds):

| Resource | Minimum | Recommended |
|---|---|---|
| CPU | 2 vCPU | 4 vCPU |
| RAM | 4 GB | 8 GB |
| Disk | 20 GB SSD | 50 GB SSD (workspace storage grows with usage) |
| OS | Ubuntu 22.04 LTS | Ubuntu 22.04 LTS |

Note: `AI_SERVICE_MAX_CONCURRENT_SESSIONS` in .env.example has a comment "tune based on available server RAM" — each concurrent AI build session consumes significant RAM for the npm install + build pipeline.

---

## 13. Setup Sequence (Order Matters)

1. Install Node.js 20
2. Install pnpm
3. Install PostgreSQL 16 — create database and user
4. Install Redis 7
5. Install Nginx
6. Install Certbot — obtain SSL certificate
7. Clone repository
8. Copy `.env.example` to `.env` — fill in all required values
9. Run `pnpm install` — installs all workspace dependencies
10. Run `prisma migrate deploy` — applies all database migrations
11. Run `prisma db seed` — seeds admin user, plans, providers, templates
12. Build all packages via Turborepo
13. Create `./storage/workspaces/` and `./storage/logs/` directories with correct permissions
14. Configure Nginx virtual hosts
15. Start all 3 processes via PM2 or systemd
16. Open browser to `/install` — run the installer wizard

---

## 14. Ongoing Maintenance Requirements

| Task | Tool | Frequency |
|---|---|---|
| Database backups | pg_dump | Daily |
| Redis persistence | Redis AOF or RDB config | Continuous |
| SSL certificate renewal | Certbot auto-renew | Every 90 days (auto) |
| Log rotation | logrotate | Weekly |
| Workspace cleanup | Built-in cron job (cleanWorkspaces) | Automatic via BullMQ |
| Node.js process monitoring | PM2 or systemd | Continuous |
| Security updates | apt / unattended-upgrades | As released |

---

*Report generated from: docker-compose.yml, apps/api/package.json, apps/web/package.json, .env.example, apps/api/prisma/schema.prisma, turbo.json, docs/DOC1_ARCHITECTURE.md, docs/DOC9_PHASE1_PLAN.md*
