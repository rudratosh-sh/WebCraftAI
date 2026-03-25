# DOCUMENT 10 — DEPLOYMENT SPEC

## 10.1 Overview

WebSwiftAI runs as three containerized services:

| Service | Image | Port |
|---|---|---|
| `web` | Next.js 15 (standalone) | 3000 |
| `api` | Express + BullMQ workers | 4000 |
| `ai-service` | Express AI orchestrator | 4001 |

Supporting infrastructure: PostgreSQL 16, Redis 7, Nginx (reverse proxy + SSL termination).

All three services share a Docker network. Only Nginx is exposed to the internet.

---

## 10.2 Local Development (docker-compose.yml)

```yaml
# docker-compose.yml — development
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: webswiftai
      POSTGRES_PASSWORD: webswiftai_dev
      POSTGRES_DB: webswiftai
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - '5432:5432'
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U webswiftai']
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    ports:
      - '6379:6379'
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 5s
      timeout: 3s
      retries: 5

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile.dev
    environment:
      DATABASE_URL: postgresql://webswiftai:webswiftai_dev@postgres:5432/webswiftai
      REDIS_URL: redis://redis:6379
      AI_SERVICE_URL: http://ai-service:4001
      AI_SERVICE_SERVER_KEY: dev-server-key
      JWT_SECRET: dev-jwt-secret-change-in-prod
      NODE_ENV: development
    volumes:
      - ./apps/api:/app/apps/api
      - ./packages:/app/packages
      - /app/node_modules
    ports:
      - '4000:4000'
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy

  ai-service:
    build:
      context: .
      dockerfile: packages/ai-service/Dockerfile.dev
    environment:
      PORT: 4001
      AI_SERVICE_SERVER_KEY: dev-server-key
      WORKSPACES_DIR: /workspaces
      NODE_ENV: development
    volumes:
      - ./packages/ai-service:/app/packages/ai-service
      - ai_workspaces:/workspaces
    ports:
      - '4001:4001'

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile.dev
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:4000
      # Socket.io uses NEXT_PUBLIC_API_URL — no separate WS URL needed
      NEXTAUTH_URL: http://localhost:3000
      NEXTAUTH_SECRET: dev-nextauth-secret
      NODE_ENV: development
    volumes:
      - ./apps/web:/app/apps/web
      - /app/node_modules
    ports:
      - '3000:3000'
    depends_on:
      - api

volumes:
  postgres_data:
  redis_data:
  ai_workspaces:
```

---

## 10.3 Dockerfiles

### apps/api/Dockerfile (production)

```dockerfile
FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared-types/package.json ./packages/shared-types/
RUN corepack enable pnpm && pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @webswiftai/api build

FROM base AS runner
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 apiuser
COPY --from=builder --chown=apiuser:nodejs /app/apps/api/dist ./dist
COPY --from=builder --chown=apiuser:nodejs /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/package.json ./
USER apiuser
EXPOSE 4000
CMD ["node", "dist/index.js"]
```

### packages/ai-service/Dockerfile (production)

```dockerfile
FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat git
WORKDIR /app

# Install Node.js build tools for native deps
RUN apk add --no-cache python3 make g++

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/ai-service/package.json ./packages/ai-service/
COPY packages/shared-types/package.json ./packages/shared-types/
RUN corepack enable pnpm && pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @webswiftai/ai-service build

FROM base AS runner
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 aiuser
COPY --from=builder --chown=aiuser:nodejs /app/packages/ai-service/dist ./dist
COPY --from=builder --chown=aiuser:nodejs /app/node_modules ./node_modules
COPY --from=builder /app/packages/ai-service/package.json ./
RUN mkdir -p /workspaces && chown aiuser:nodejs /workspaces
USER aiuser
EXPOSE 4001
CMD ["node", "dist/index.js"]
```

### apps/web/Dockerfile (production)

```dockerfile
FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/
COPY packages/shared-types/package.json ./packages/shared-types/
RUN corepack enable pnpm && pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @webswiftai/web build

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/web/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
```

> next.config.ts must have `output: 'standalone'` for the standalone build to work.

---

## 10.4 Nginx Configuration (Production)

```nginx
# /etc/nginx/sites-available/webswiftai.conf

# Rate limiting zones
limit_req_zone $binary_remote_addr zone=api:10m rate=30r/m;
limit_req_zone $binary_remote_addr zone=auth:10m rate=10r/m;

# Redirect HTTP → HTTPS
server {
    listen 80;
    server_name webswiftai.app *.webswiftai.app;
    return 301 https://$host$request_uri;
}

# Main app + API
server {
    listen 443 ssl http2;
    server_name webswiftai.app;

    ssl_certificate     /etc/letsencrypt/live/webswiftai.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/webswiftai.app/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;

    # Next.js frontend
    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    # Express API
    location /api/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass         http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    # Auth endpoints — stricter rate limit
    location /api/v1/auth/ {
        limit_req zone=auth burst=5 nodelay;
        proxy_pass         http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    # Socket.IO — requires upgrade headers
    location /socket.io/ {
        proxy_pass         http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection "upgrade";
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_read_timeout 86400s;
    }
}

# Wildcard subdomain — user-published sites
server {
    listen 443 ssl http2;
    server_name ~^(?<subdomain>[a-z0-9-]+)\.webswiftai\.app$;

    ssl_certificate     /etc/letsencrypt/live/webswiftai.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/webswiftai.app/privkey.pem;

    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }
}
```

> Wildcard SSL: use `certbot certonly --dns-cloudflare -d webswiftai.app -d *.webswiftai.app`

---

## 10.5 Production docker-compose.prod.yml

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    # NOT exposed to host — internal network only
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U ${DB_USER}']
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    healthcheck:
      test: ['CMD', 'redis-cli', '-a', '${REDIS_PASSWORD}', 'ping']
      interval: 10s
      timeout: 3s
      retries: 5

  api:
    image: ghcr.io/your-org/webswiftai-api:${IMAGE_TAG:-latest}
    restart: unless-stopped
    env_file: .env.production
    ports:
      - '127.0.0.1:4000:4000'
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ['CMD', 'wget', '-qO-', 'http://localhost:4000/health']
      interval: 30s
      timeout: 10s
      retries: 3

  ai-service:
    image: ghcr.io/your-org/webswiftai-ai-service:${IMAGE_TAG:-latest}
    restart: unless-stopped
    env_file: .env.production
    ports:
      - '127.0.0.1:4001:4001'
    volumes:
      - ai_workspaces:/workspaces
    healthcheck:
      test: ['CMD', 'wget', '-qO-', 'http://localhost:4001/health']
      interval: 30s
      timeout: 10s
      retries: 3

  web:
    image: ghcr.io/your-org/webswiftai-web:${IMAGE_TAG:-latest}
    restart: unless-stopped
    env_file: .env.production
    ports:
      - '127.0.0.1:3000:3000'
    depends_on:
      - api

volumes:
  postgres_data:
  redis_data:
  ai_workspaces:
```

---

## 10.6 Environment Variables (.env.production)

```bash
# ── App ──────────────────────────────────────────────────────────────────────
NODE_ENV=production
APP_URL=https://webswiftai.app
APP_NAME=WebSwiftAI

# ── Database ─────────────────────────────────────────────────────────────────
DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/${DB_NAME}?schema=public
DB_USER=webswiftai
DB_PASSWORD=<strong-random-password>
DB_NAME=webswiftai

# ── Redis ────────────────────────────────────────────────────────────────────
REDIS_URL=redis://:${REDIS_PASSWORD}@redis:6379
REDIS_PASSWORD=<strong-random-password>

# ── Auth ─────────────────────────────────────────────────────────────────────
JWT_SECRET=<64-char-random-hex>
JWT_REFRESH_SECRET=<64-char-random-hex>
JWT_EXPIRES_IN=7d
# NOTE: 7d access token chosen for Phase 1 simplicity. Phase 2 will implement
# silent token refresh in api-client.ts to support 15m access tokens.
JWT_REFRESH_EXPIRES_IN=30d
NEXTAUTH_SECRET=<64-char-random-hex>
NEXTAUTH_URL=https://webswiftai.app

# ── AI Service ───────────────────────────────────────────────────────────────
AI_SERVICE_URL=http://ai-service:4001
AI_SERVICE_SERVER_KEY=<64-char-random-hex>
WORKSPACES_DIR=/workspaces

# ── AI Providers ─────────────────────────────────────────────────────────────
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
DEEPSEEK_API_KEY=...
GROK_API_KEY=...
ZHIPUAI_API_KEY=...

# ── Email (SMTP) ──────────────────────────────────────────────────────────────
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG....
SMTP_FROM=noreply@webswiftai.app

# ── Storage (S3-compatible) ───────────────────────────────────────────────────
S3_ENDPOINT=https://s3.amazonaws.com
S3_BUCKET=webswiftai-assets
S3_REGION=us-east-1
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
S3_PUBLIC_URL=https://assets.webswiftai.app

# ── Payments ─────────────────────────────────────────────────────────────────
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_MODE=live

# ── Monitoring ───────────────────────────────────────────────────────────────
SENTRY_DSN=https://...@sentry.io/...
```

> Generate secrets: `openssl rand -hex 64`

---

## 10.7 CI/CD — GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Build & Deploy

on:
  push:
    branches: [main]

env:
  REGISTRY: ghcr.io
  ORG: your-org

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    strategy:
      matrix:
        service:
          - { name: api,        dockerfile: apps/api/Dockerfile }
          - { name: ai-service, dockerfile: packages/ai-service/Dockerfile }
          - { name: web,        dockerfile: apps/web/Dockerfile }

    steps:
      - uses: actions/checkout@v4

      - name: Log in to GHCR
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and push ${{ matrix.service.name }}
        uses: docker/build-push-action@v5
        with:
          context: .
          file: ${{ matrix.service.dockerfile }}
          push: true
          tags: |
            ${{ env.REGISTRY }}/${{ env.ORG }}/webswiftai-${{ matrix.service.name }}:latest
            ${{ env.REGISTRY }}/${{ env.ORG }}/webswiftai-${{ matrix.service.name }}:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    needs: build
    runs-on: ubuntu-latest

    steps:
      - name: Deploy to production
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.PROD_HOST }}
          username: ${{ secrets.PROD_USER }}
          key: ${{ secrets.PROD_SSH_KEY }}
          script: |
            cd /opt/webswiftai
            echo "IMAGE_TAG=${{ github.sha }}" > .image_tag
            docker compose -f docker-compose.prod.yml pull
            docker compose -f docker-compose.prod.yml up -d --no-deps api ai-service web
            docker compose -f docker-compose.prod.yml exec -T api npx prisma migrate deploy
            docker image prune -f
```

---

## 10.8 Database Migration Strategy

### Development

```bash
# Create a new migration after editing prisma/schema.prisma
npx prisma migrate dev --name <description>

# Reset DB (dev only — destroys all data)
npx prisma migrate reset

# Seed
npx prisma db seed
```

### Production

Migrations run automatically in the deploy pipeline via:
```bash
npx prisma migrate deploy
```

This applies all pending migrations without resetting data. It is idempotent — safe to run on every deploy.

**Rules:**
- Never use `migrate reset` in production
- Never edit a migration file after it has been applied to any environment
- Destructive changes (column drops, renames) must be done in two deploys: first add the new column, migrate data, then drop the old column in a follow-up deploy
- Keep `prisma/migrations/` committed to git — it is the source of truth for schema history

### Backup before migration

```bash
# Run before every production deploy
pg_dump -U webswiftai -h localhost webswiftai > backup_$(date +%Y%m%d_%H%M%S).sql
```

---

## 10.9 Workspace Storage Strategy

The AI service writes React project files to `/workspaces/{workspace_id}/`. In production this volume must be:

1. Persistent across container restarts (Docker named volume or mounted EBS/NFS)
2. Large enough — each workspace is ~5–50 MB of source + build output
3. Cleaned up by the `CleanupWorkspacesJob` (runs nightly, removes workspaces older than 30 days with no active project)

For multi-instance scaling, replace the local volume with an NFS mount or S3-backed FUSE filesystem (e.g., `s3fs` or `goofys`). For Phase 1, a single instance with a named Docker volume is sufficient.

```typescript
// packages/ai-service/src/config.ts
export const config = {
  workspacesDir: process.env.WORKSPACES_DIR ?? '/workspaces',
  serverKey:     process.env.AI_SERVICE_SERVER_KEY!,
  port:          parseInt(process.env.PORT ?? '4001'),
  apiCallbackTimeout: 30_000,  // ms — webhook POST timeout
};
```

---

## 10.10 Health Check Endpoints

Both `api` and `ai-service` must expose `/health` for Docker and load balancer checks.

```typescript
// apps/api/src/routes/health.ts
import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'error', error: String(err) });
  }
});

export default router;
```

```typescript
// packages/ai-service/src/routes/health.ts
import { Router } from 'express';
import { sessionStore } from '../sessions/SessionStore';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    activeSessions: sessionStore.activeCount(),
    timestamp: new Date().toISOString(),
  });
});

export default router;
```

---

## 10.11 Monitoring Checklist

### Logging

- Use `pino` in all services — structured JSON logs
- Log levels: `error`, `warn`, `info`, `debug`
- Include `requestId` (UUID) on every HTTP request via middleware
- Ship logs to a log aggregator (Loki + Grafana, or Datadog, or CloudWatch)

```typescript
// apps/api/src/lib/logger.ts
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  ...(process.env.NODE_ENV === 'development' && {
    transport: { target: 'pino-pretty' },
  }),
});
```

### Error Tracking

- Integrate Sentry in all three services
- Capture unhandled promise rejections and uncaught exceptions
- Tag errors with `service`, `userId`, `sessionId` where available

```typescript
// apps/api/src/index.ts (excerpt)
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
});
```

### Key Metrics to Alert On

| Metric | Warning | Critical |
|---|---|---|
| API p95 latency | > 500ms | > 2s |
| AI session queue depth | > 10 | > 50 |
| DB connection pool usage | > 70% | > 90% |
| Redis memory usage | > 70% | > 90% |
| Workspace disk usage | > 70% | > 85% |
| Failed job rate (BullMQ) | > 5% | > 20% |

### Uptime Monitoring

Use an external uptime monitor (Better Uptime, UptimeRobot, or Pingdom) to hit `GET /health` on both `api` and `ai-service` every 60 seconds. Alert on 2 consecutive failures.

---

## 10.12 SSL Certificate Renewal

```bash
# Initial wildcard cert (requires DNS challenge)
certbot certonly \
  --dns-cloudflare \
  --dns-cloudflare-credentials /etc/letsencrypt/cloudflare.ini \
  -d webswiftai.app \
  -d *.webswiftai.app \
  --email admin@webswiftai.app \
  --agree-tos

# Auto-renewal via cron (runs twice daily)
0 0,12 * * * certbot renew --quiet && nginx -s reload
```

---

## 10.13 Scaling Notes (Post-Phase 1)

When traffic grows beyond a single server:

1. **API horizontal scaling**: Add a second `api` instance behind a load balancer. Socket.IO requires sticky sessions for Phase 2 multi-instance deployments. Phase 1 runs a single `api` instance — no sticky sessions or Redis adapter needed. Phase 2 will add `socket.io-redis-adapter` when horizontal scaling is required. BullMQ workers can run in a separate process or separate container.

2. **AI service scaling**: Each instance is stateless except for the `/workspaces` volume. Use NFS or S3-FUSE for shared workspace storage, then scale horizontally. Add a Redis-backed session registry so any instance can answer `/api/status/:sessionId`.

3. **Database**: Add a read replica for analytics queries. Use PgBouncer for connection pooling if connection count becomes a bottleneck.

4. **CDN**: Put Cloudflare in front of the Next.js app. Cache static assets aggressively. Use `Cache-Control: public, max-age=31536000, immutable` for hashed Next.js chunks.

5. **Workspace cleanup**: As user count grows, the nightly cleanup job becomes critical. Consider moving workspace storage to S3 and serving build output directly from S3 + CloudFront instead of the AI service filesystem.
