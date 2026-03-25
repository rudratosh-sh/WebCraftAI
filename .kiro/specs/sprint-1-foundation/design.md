# Design Document — Sprint 1: Foundation

## Introduction

This document specifies the technical design for Sprint 1 Foundation, covering the monorepo structure, database schema, API architecture, and authentication UI. All designs reference the complete documentation set (DOC1-DOC15) and Stitch design files.

## Stitch Design References

Sprint 1 implements the following Stitch designs:

| Screen | Stitch Folder | Path |
|--------|---------------|------|
| Login | login_page | stich_designs/stitch_page_content_ui_sections_map_doc14/login_page/ |
| Login (session expired) | login_session_expired | stich_designs/stitch_page_content_ui_sections_map_doc14/login_session_expired/ |
| Register | register_page | stich_designs/stitch_page_content_ui_sections_map_doc14/register_page/ |

**Implementation Rule:** Before implementing any UI component, developers MUST:
1. Open the Stitch folder for that screen
2. Review screen.png for visual design
3. Review code.html for HTML structure and layout
4. Translate Stitch hardcoded values to DOC13 CSS custom properties
5. Cross-reference DOC14 for content and data sources

## Technology Stack

### Monorepo Management
- **Turborepo**: Build system for monorepo task orchestration
- **pnpm workspaces**: Package manager with workspace support
- **TypeScript 5.3+**: Strict mode enabled across all packages

### Frontend (apps/web)
- **Next.js 15**: React framework with App Router
- **React 19**: UI library
- **NextAuth.js v5**: Authentication and session management
- **TanStack Query v5**: Server state management
- **Zustand**: Client state management
- **Tailwind CSS 3.4**: Utility-first CSS framework
- **shadcn/ui**: Component library built on Radix UI
- **Framer Motion**: Animation library
- **socket.io-client**: Real-time communication

### Backend (apps/api)
- **Express 4.18**: Web framework
- **Prisma 5.x**: ORM and database toolkit
- **PostgreSQL 16**: Primary database
- **Redis 7**: Session store and cache
- **Socket.io**: Real-time communication server
- **BullMQ**: Job queue (placeholder in Sprint 1)
- **bcrypt**: Password hashing
- **jsonwebtoken**: JWT signing and verification
- **pino**: Structured logging
- **ioredis**: Redis client

### AI Service (packages/ai-service)
- **Express 4.18**: HTTP server (placeholder in Sprint 1)
- **TypeScript**: Strict mode

### Infrastructure
- **Docker Compose**: Local development orchestration
- **PostgreSQL 16**: Database
- **Redis 7**: Cache and session store

## File Structure

All file paths follow DOC11 exactly. Key files created in Sprint 1:

### Monorepo Root
```
webswiftai/
├── package.json                    # Root workspace definition
├── pnpm-workspace.yaml             # Workspace packages declaration
├── turbo.json                      # Turborepo pipeline config
├── .env.example                    # All environment variables
├── .gitignore                      # Version control exclusions
└── docker-compose.yml              # Dev services orchestration
```

### apps/web (Next.js)
```
apps/web/
├── package.json                    # Next.js dependencies
├── tsconfig.json                   # TypeScript config
├── next.config.ts                  # Next.js config
├── tailwind.config.ts              # Tailwind config
├── postcss.config.js               # PostCSS config
├── Dockerfile.dev                  # Dev container
├── app/
│   ├── layout.tsx                  # Root layout with providers
│   ├── globals.css                 # Global CSS + custom properties
│   ├── (auth)/
│   │   ├── layout.tsx              # Auth card layout
│   │   ├── login/page.tsx          # Login page
│   │   └── register/page.tsx       # Register page
│   ├── dashboard/
│   │   ├── layout.tsx              # Dashboard shell
│   │   └── page.tsx                # Dashboard home (placeholder)
│   └── api/
│       ├── auth/[...nextauth]/route.ts  # NextAuth handler
│       └── health/route.ts         # Health check
├── components/
│   ├── ui/                         # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── toast.tsx
│   │   └── separator.tsx
│   └── shared/
│       ├── Sidebar.tsx             # Dashboard sidebar
│       └── Topbar.tsx              # Dashboard topbar
├── lib/
│   ├── auth.ts                     # NextAuth config
│   ├── api-client.ts               # API fetch wrapper
│   └── utils.ts                    # Utility functions
└── types/
    └── index.ts                    # Type exports
```

### apps/api (Express)
```
apps/api/
├── package.json                    # Express dependencies
├── tsconfig.json                   # TypeScript config
├── Dockerfile.dev                  # Dev container
├── prisma/
│   ├── schema.prisma               # Complete schema (29 models)
│   ├── seed.ts                     # Database seed data
│   └── migrations/                 # Migration files
└── src/
    ├── index.ts                    # Server entry point
    ├── routes/
    │   ├── health.routes.ts        # Health check route
    │   └── auth.routes.ts          # Auth endpoints
    ├── controllers/
    │   └── auth.controller.ts      # Auth logic
    ├── middleware/
    │   └── auth.middleware.ts      # JWT validation
    ├── lib/
    │   ├── prisma.ts               # Prisma client
    │   ├── redis.ts                # Redis client
    │   ├── jwt.ts                  # JWT helpers
    │   └── logger.ts               # Pino logger
    └── types/
        ├── dto.ts                  # Data transfer objects
        └── express.d.ts            # Express type augmentation
```

### packages/ai-service
```
packages/ai-service/
├── package.json                    # Dependencies
├── tsconfig.json                   # TypeScript config
├── Dockerfile.dev                  # Dev container
└── src/
    └── index.ts                    # Placeholder server
```

### packages/shared-types
```
packages/shared-types/
├── package.json                    # Package definition
└── src/
    └── api.types.ts                # Shared types
```

## Database Design

### Schema Overview

The complete Prisma schema defines 29 models across 9 functional groups:

1. **Core System** (5): SystemSetting, Language, AuditLog, CronLog, SentryPendingReport
2. **Users & Auth** (5): User, UserAiSettings, UserConsent, DataExportRequest, AccountDeletionRequest
3. **Plans & Billing** (4): Plan, Subscription, Transaction, Plugin
4. **AI Providers & Builders** (3): AiProvider, Builder, BuildCreditUsage
5. **Projects** (3): Project, ProjectFile, ProjectShare
6. **Templates** (2): Template, PlanTemplate
7. **Referral System** (3): ReferralCode, Referral, ReferralCreditTransaction
8. **Notifications** (1): UserNotification
9. **Landing Page** (3): LandingSection, LandingContent, LandingItem

Total: 29 models. Verify with: `grep -c "^model " apps/api/prisma/schema.prisma` → must return 29.

### Key Models for Sprint 1

#### User Model
```prisma
model User {
  id                  Int       @id @default(autoincrement())
  name                String
  email               String    @unique
  emailVerifiedAt     DateTime?
  password            String    // bcrypt hash
  rememberToken       String?
  avatar              String?
  role                UserRole  @default(user)
  status              UserStatus @default(active)
  locale              String?   @default("en")
  
  // Billing
  planId              Int?
  plan                Plan?     @relation(fields: [planId], references: [id])
  stripeCustomerId    String?   @unique
  
  // Build credits
  buildCredits        BigInt    @default(0)
  creditsResetAt      DateTime?
  
  // Referral
  referralCreditBalance Decimal @default(0) @db.Decimal(10, 2)
  referredByUserId    Int?
  referredByUser      User?     @relation("UserReferrals", fields: [referredByUserId], references: [id])
  referredUsers       User[]    @relation("UserReferrals")
  referralCodeIdUsed  Int?
  referralCodeUsed    ReferralCode? @relation("UsedReferralCode", fields: [referralCodeIdUsed], references: [id])
  
  createdAt           DateTime  @default(now())
  updatedAt           DateTime  @updatedAt
  
  // Relations
  projects            Project[]
  subscriptions       Subscription[]
  transactions        Transaction[]
  aiSettings          UserAiSettings?
  notifications       UserNotification[]
  referralCode        ReferralCode?
  referrals           Referral[]
  buildCreditUsage    BuildCreditUsage[]
  consents            UserConsent[]
  dataExportRequests  DataExportRequest[]
  accountDeletionRequests AccountDeletionRequest[]
  auditLogs           AuditLog[]
  projectShares       ProjectShare[]
  
  @@index([email])
  @@index([role])
  @@index([status])
  @@index([planId])
  @@map("users")
}
```

#### Plan Model
```prisma
model Plan {
  id          Int      @id @default(autoincrement())
  name        String
  slug        String   @unique
  description String?  @db.Text
  price       Decimal  @default(0) @db.Decimal(10, 2)
  billingPeriod String @default("monthly")
  
  features    Json?
  isActive    Boolean  @default(true)
  isPopular   Boolean  @default(false)
  sortOrder   Int      @default(0)
  
  // AI configuration
  aiProviderId          Int?
  aiProvider            AiProvider? @relation("PrimaryProvider", fields: [aiProviderId], references: [id])
  fallbackAiProviderIds Json?
  builderId             Int?
  builder               Builder?    @relation(fields: [builderId], references: [id])
  
  // Enforced limits
  monthlyBuildCredits   BigInt   @default(0)
  allowUserAiApiKey     Boolean  @default(false)
  maxProjects           Int?
  
  enableSubdomains          Boolean @default(false)
  maxSubdomainsPerUser      Int?
  allowPrivateVisibility    Boolean @default(false)
  enableCustomDomains       Boolean @default(false)
  maxCustomDomainsPerUser   Int?
  enableFirebase            Boolean @default(false)
  allowUserFirebaseConfig   Boolean @default(false)
  enableFileStorage         Boolean @default(false)
  maxStorageMb              BigInt?  @db.BigInt
  maxFileSizeMb             Int      @default(10)
  allowedFileTypes          Json?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  users         User[]
  subscriptions Subscription[]
  templates     PlanTemplate[]
  
  @@map("plans")
}
```

### Seed Data

The seed script creates (source: DOC2 §2.4 — idempotent via upsert):

1. **Admin User**
   - Email: admin@webswiftai.local
   - Password: admin123! (bcrypt hashed, cost factor 12)
   - Role: admin
   - Status: active
   - emailVerifiedAt: current timestamp

2. **AI Providers**
   - OpenAI (type: openai, isDefault: true)
   - Anthropic (type: anthropic, isDefault: false)

3. **Builder**
   - Name: "Default Builder"
   - URL: http://localhost:4001 (env: AI_SERVICE_URL)
   - maxIterations: 20
   - Status: active

4. **Plans** (3 plans from DOC2 seed)
   - Free (slug: free): 50,000 credits/month, 3 max projects
   - Pro (slug: pro): 500,000 credits/month, unlimited projects, $29/month
   - Business (slug: business): 2,000,000 credits/month, unlimited everything, $99/month

5. **Templates** (5 templates from DOC2 seed)
   - Blank (slug: blank)
   - Landing Page (slug: landing-page)
   - Portfolio (slug: portfolio)
   - SaaS Dashboard (slug: saas-dashboard)
   - E-commerce (slug: ecommerce)

6. **Languages** (10 languages — exact list from DOC2 §2.4)
   - English (en, isDefault: true)
   - Spanish (es)
   - French (fr)
   - German (de)
   - Portuguese (pt)
   - Arabic (ar, isRtl: true)
   - Chinese (zh)
   - Japanese (ja)
   - Russian (ru)
   - Indonesian (id)

7. **Plugins** (all status=inactive until configured)
   - Stripe (slug: stripe, type: payment_gateway)
   - PayPal (slug: paypal, type: payment_gateway)
   - Bank Transfer (slug: bank_transfer, type: payment_gateway)

8. **System Settings** (defaults from DOC2 seed)
   - app_name, app_url, registration_enabled, email_verification_required, default_ai_provider_id, etc.

## API Design

### Authentication Endpoints

All auth endpoints are mounted at `/api/v1/auth/`.

#### POST /api/v1/auth/register

**Request:**
```typescript
{
  name: string;
  email: string;
  password: string;
  referralCode?: string;
}
```

**Response 201:**
```typescript
{
  data: {
    user: UserDto;
    token: string;
    refreshToken: string;
  }
}
```

**Errors:**
- 422 `auth/email_taken`: Email already registered
- 422 `auth/weak_password`: Password < 8 characters
- 422 `validation/invalid_input`: Missing required fields

**Business Logic:**
1. Validate input (name, email, password required)
2. Check email uniqueness
3. Validate password length >= 8
4. Hash password with bcrypt (cost factor 12)
5. Create user record with status=active, role=user
6. Assign free plan (planId = 1)
7. Generate JWT (7d expiry) and refresh token (30d expiry)
8. Return user data + tokens

#### POST /api/v1/auth/login

**Request:**
```typescript
{
  email: string;
  password: string;
}
```

**Response 200:**
```typescript
{
  data: {
    user: UserDto;
    token: string;
    refreshToken: string;
  }
}
```

**Errors:**
- 401 `auth/invalid_credentials`: Wrong email or password
- 401 `auth/account_suspended`: User status is suspended
- 401 `auth/account_banned`: User status is banned

**Business Logic:**
1. Find user by email (case-insensitive)
2. Compare password with bcrypt
3. Check user status (must be active)
4. Generate JWT and refresh token
5. Return user data + tokens

#### POST /api/v1/auth/refresh

**Request:**
```typescript
{
  refreshToken: string;
}
```

**Response 200:**
```typescript
{
  data: {
    token: string;
    refreshToken: string;
  }
}
```

**Errors:**
- 401 `auth/invalid_refresh_token`: Token invalid or expired

**Business Logic:**
1. Verify refresh token signature
2. Check token not expired
3. Find user by token payload
4. Generate new JWT and refresh token
5. Invalidate old refresh token (store in Redis blacklist)
6. Return new token pair

#### POST /api/v1/auth/logout

**Request:** None (JWT in Authorization header)

**Response 200:**
```typescript
{
  data: {
    success: true;
  }
}
```

**Business Logic:**
1. Validate JWT
2. Add refresh token to Redis blacklist
3. Return success

#### GET /api/v1/auth/me

**Request:** None (JWT in Authorization header)

**Response 200:**
```typescript
{
  data: {
    user: UserDto & {
      plan: PlanDto;
      subscription: SubscriptionDto | null;
      buildCredits: number;
    }
  }
}
```

**Errors:**
- 401: No token or invalid token

**Business Logic:**
1. Validate JWT via auth.middleware.ts
2. Load user with plan relation
3. Load active subscription (if any)
4. Return user data

### Health Check Endpoint

#### GET /health

**Response 200:**
```typescript
{
  db: "ok" | "error";
  redis: "ok" | "error";
}
```

**Response 503:** If any service is down

**Business Logic:**
1. Ping PostgreSQL: `SELECT 1`
2. Ping Redis: `PING`
3. Return status for each

## Frontend Design

### Page Designs

#### Login Page (/login)

**Layout:** Auth Card (centered, no sidebar)

**Stitch Reference:** `login_page/`

**Components:**
- Auth card container (max-w-[400px], centered, rounded-xl, shadow-md)
- App logo (32px, centered above card)
- Card heading: "Welcome back" (text-2xl, font-bold)
- Card subheading: "Sign in to your account to continue" (text-sm, text-secondary)
- Email input (type=email, autocomplete=email)
- Password input (type=password, autocomplete=current-password)
- "Forgot password?" link (text-xs, text-link, right-aligned)
- "Sign in" button (full-width, variant=primary, size=lg)
- OAuth divider: "or continue with"
- "Continue with Google" button (full-width, variant=secondary)
- Register link: "Don't have an account? Create one"

**Session Expired State:**
When URL contains `?expired=true`, display amber info banner above form:
- AlertCircle icon (text-warning, 16px)
- Message: "Your session has expired. Please sign in again."

**Responsive:**
- Mobile: Full-width card, no rounded corners, no shadow
- Desktop: max-w-[400px] centered card with shadow-md and rounded-xl

#### Register Page (/register)

**Layout:** Auth Card (centered, no sidebar)

**Stitch Reference:** `register_page/`

**Components:**
- Auth card container (same as login)
- App logo (32px, centered above card)
- Card heading: "Create your account" (text-2xl, font-bold)
- Card subheading: "Start building AI-powered websites today" (text-sm, text-secondary)
- Name input (type=text, autocomplete=name)
- Email input (type=email, autocomplete=email)
- Password input (type=password, autocomplete=new-password)
  - Helper text: "Must be at least 8 characters"
- Referral code input (optional, type=text)
  - Helper text: "Leave blank if you don't have one"
- "Create account" button (full-width, variant=primary, size=lg)
- OAuth divider: "or continue with"
- "Continue with Google" button (full-width, variant=secondary)
- Login link: "Already have an account? Sign in"

**Responsive:** Same as login page

#### Dashboard Page (/dashboard)

**Layout:** Dashboard Shell (sidebar + topbar)

**Components:**
- Sidebar (w-64, fixed left, full height)
  - App logo (top)
  - Navigation links: Projects, Billing, Referral, Settings
  - User info section (bottom): avatar, name, plan badge
- Topbar (h-14, fixed top, border-bottom)
  - Notification bell icon (right side)
  - User avatar (right side)
  - User menu dropdown: Profile, Settings, Sign out
- Main content area (placeholder in Sprint 1)

**Responsive:**
- Mobile: Sidebar collapses to hamburger menu
- Desktop: Sidebar always visible

### globals.css Design Tokens

All CSS custom properties from DOC13 §1. Source of truth is DOC13 — never use hardcoded hex values.

```css
/* ─── PRIMITIVE COLOR RAMPS (DOC13 §1.1) — never change between modes ─── */
:root {
  --color-gray-50: #f9fafb;   --color-gray-100: #f3f4f6;
  --color-gray-200: #e5e7eb;  --color-gray-300: #d1d5db;
  --color-gray-400: #9ca3af;  --color-gray-500: #6b7280;
  --color-gray-600: #4b5563;  --color-gray-700: #374151;
  --color-gray-800: #1f2937;  --color-gray-900: #111827;
  --color-gray-950: #030712;

  --color-violet-50: #f5f3ff;  --color-violet-100: #ede9fe;
  --color-violet-200: #ddd6fe; --color-violet-300: #c4b5fd;
  --color-violet-400: #a78bfa; --color-violet-500: #8b5cf6;
  --color-violet-600: #7c3aed; --color-violet-700: #6d28d9;
  --color-violet-800: #5b21b6; --color-violet-900: #4c1d95;
  --color-violet-950: #2e1065;

  --color-blue-500: #3b82f6;   --color-blue-600: #2563eb;
  --color-emerald-600: #059669;
  --color-amber-600: #d97706;
  --color-rose-400: #fb7185;   --color-rose-500: #f43f5e;
  --color-rose-600: #e11d48;
  /* (full ramps for blue, emerald, amber, rose per DOC13 §1.1) */
}

/* ─── SEMANTIC TOKENS — LIGHT MODE (DOC13 §1.2) ─── */
:root {
  --bg-canvas:          var(--color-gray-50);
  --bg-surface:         #ffffff;
  --bg-surface-raised:  var(--color-gray-50);
  --bg-overlay:         rgb(0 0 0 / 0.4);
  --bg-inverse:         var(--color-gray-900);
  --bg-primary:         var(--color-violet-600);
  --bg-primary-hover:   var(--color-violet-700);
  --bg-primary-active:  var(--color-violet-800);
  --bg-secondary:       var(--color-gray-100);
  --bg-secondary-hover: var(--color-gray-200);
  --bg-danger:          var(--color-rose-600);
  --bg-danger-hover:    var(--color-rose-700);
  --bg-info:            var(--color-blue-50);
  --bg-success:         var(--color-emerald-50);
  --bg-warning:         var(--color-amber-50);
  --bg-error:           var(--color-rose-50);

  --text-primary:    var(--color-gray-900);
  --text-secondary:  var(--color-gray-600);
  --text-tertiary:   var(--color-gray-400);
  --text-disabled:   var(--color-gray-300);
  --text-inverse:    var(--color-gray-50);
  --text-on-primary: #ffffff;
  --text-link:       var(--color-violet-600);
  --text-link-hover: var(--color-violet-700);
  --text-danger:     var(--color-rose-600);
  --text-success:    var(--color-emerald-600);
  --text-warning:    var(--color-amber-600);

  --border-default: var(--color-gray-200);
  --border-strong:  var(--color-gray-300);
  --border-input:   var(--color-gray-300);
  --border-focus:   var(--color-violet-500);
  --border-danger:  var(--color-rose-400);

  --brand-primary:       var(--color-violet-600);
  --brand-primary-hover: var(--color-violet-700);
  --brand-gradient-from: var(--color-violet-500);
  --brand-gradient-to:   var(--color-blue-500);

  --shadow-xs:    0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-sm:    0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  --shadow-md:    0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --shadow-lg:    0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --shadow-focus: 0 0 0 3px rgb(124 58 237 / 0.2);

  --radius-sm: 4px;  --radius-md: 8px;
  --radius-lg: 12px; --radius-xl: 16px;
  --radius-2xl: 24px; --radius-full: 9999px;

  --gradient-brand: linear-gradient(135deg, var(--brand-gradient-from), var(--brand-gradient-to));
}

/* ─── DARK MODE BLOCK 1: Manual toggle (DOC13 §1.3) ─── */
/* Applied when ThemeProvider sets class="dark" on <html> */
.dark {
  --bg-canvas:          var(--color-gray-950);
  --bg-surface:         var(--color-gray-900);
  --bg-surface-raised:  var(--color-gray-800);
  --bg-overlay:         rgb(0 0 0 / 0.6);
  --bg-inverse:         var(--color-gray-50);
  --bg-primary:         var(--color-violet-600);
  --bg-primary-hover:   var(--color-violet-500);
  --bg-primary-active:  var(--color-violet-700);
  --bg-secondary:       var(--color-gray-800);
  --bg-secondary-hover: var(--color-gray-700);
  --bg-danger:          var(--color-rose-600);
  --bg-danger-hover:    var(--color-rose-500);
  --bg-info:    rgb(37 99 235 / 0.15);
  --bg-success: rgb(5 150 105 / 0.15);
  --bg-warning: rgb(217 119 6 / 0.15);
  --bg-error:   rgb(225 29 72 / 0.15);

  --text-primary:    var(--color-gray-50);
  --text-secondary:  var(--color-gray-400);
  --text-tertiary:   var(--color-gray-600);
  --text-disabled:   var(--color-gray-700);
  --text-inverse:    var(--color-gray-900);
  --text-on-primary: #ffffff;
  --text-link:       var(--color-violet-400);
  --text-link-hover: var(--color-violet-300);
  --text-danger:     var(--color-rose-400);
  --text-success:    var(--color-emerald-400);
  --text-warning:    var(--color-amber-400);

  --border-default: var(--color-gray-800);
  --border-strong:  var(--color-gray-700);
  --border-input:   var(--color-gray-700);
  --border-focus:   var(--color-violet-400);
  --border-danger:  var(--color-rose-500);

  --brand-primary:       var(--color-violet-400);
  --brand-primary-hover: var(--color-violet-300);

  --shadow-xs:    0 1px 2px 0 rgb(0 0 0 / 0.2);
  --shadow-sm:    0 1px 3px 0 rgb(0 0 0 / 0.3), 0 1px 2px -1px rgb(0 0 0 / 0.3);
  --shadow-md:    0 4px 6px -1px rgb(0 0 0 / 0.4), 0 2px 4px -2px rgb(0 0 0 / 0.4);
  --shadow-lg:    0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.5);
  --shadow-focus: 0 0 0 3px rgb(167 139 250 / 0.25);
}

/* ─── DARK MODE BLOCK 2: System preference (DOC13 §1.3) ─── */
/* Applied when OS is dark AND user has NOT manually forced light mode (.light class absent) */
/* Both blocks contain IDENTICAL token values — this is intentional per DOC13 */
@media (prefers-color-scheme: dark) {
  :root:not(.light) {
    --bg-canvas:          var(--color-gray-950);
    --bg-surface:         var(--color-gray-900);
    --bg-surface-raised:  var(--color-gray-800);
    --bg-overlay:         rgb(0 0 0 / 0.6);
    --bg-inverse:         var(--color-gray-50);
    --bg-primary:         var(--color-violet-600);
    --bg-primary-hover:   var(--color-violet-500);
    --bg-primary-active:  var(--color-violet-700);
    --bg-secondary:       var(--color-gray-800);
    --bg-secondary-hover: var(--color-gray-700);
    --bg-danger:          var(--color-rose-600);
    --bg-danger-hover:    var(--color-rose-500);
    --bg-info:    rgb(37 99 235 / 0.15);
    --bg-success: rgb(5 150 105 / 0.15);
    --bg-warning: rgb(217 119 6 / 0.15);
    --bg-error:   rgb(225 29 72 / 0.15);

    --text-primary:    var(--color-gray-50);
    --text-secondary:  var(--color-gray-400);
    --text-tertiary:   var(--color-gray-600);
    --text-disabled:   var(--color-gray-700);
    --text-inverse:    var(--color-gray-900);
    --text-on-primary: #ffffff;
    --text-link:       var(--color-violet-400);
    --text-link-hover: var(--color-violet-300);
    --text-danger:     var(--color-rose-400);
    --text-success:    var(--color-emerald-400);
    --text-warning:    var(--color-amber-400);

    --border-default: var(--color-gray-800);
    --border-strong:  var(--color-gray-700);
    --border-input:   var(--color-gray-700);
    --border-focus:   var(--color-violet-400);
    --border-danger:  var(--color-rose-500);

    --brand-primary:       var(--color-violet-400);
    --brand-primary-hover: var(--color-violet-300);

    --shadow-xs:    0 1px 2px 0 rgb(0 0 0 / 0.2);
    --shadow-sm:    0 1px 3px 0 rgb(0 0 0 / 0.3), 0 1px 2px -1px rgb(0 0 0 / 0.3);
    --shadow-md:    0 4px 6px -1px rgb(0 0 0 / 0.4), 0 2px 4px -2px rgb(0 0 0 / 0.4);
    --shadow-lg:    0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.5);
    --shadow-focus: 0 0 0 3px rgb(167 139 250 / 0.25);
  }
}
```

**Implementation note:** Two separate dark mode blocks are required. The `.dark` block handles manual toggle (ThemeProvider adds/removes the class). The `@media` block handles system preference auto-apply. Without the `@media` block, users with OS dark mode set will see light mode until they manually toggle. Both blocks contain identical token values — this is correct per DOC13 §1.3.

### Component Specifications

#### Button Component

**File:** `apps/web/components/ui/button.tsx`

**Variants:**
- `primary`: bg-primary, text-on-primary, shadow-sm
- `secondary`: bg-secondary, border, text-primary
- `ghost`: bg-transparent, text-secondary, hover:bg-secondary
- `danger`: bg-danger, text-on-primary
- `link`: bg-transparent, text-link, underline on hover

**Sizes:**
- `sm`: h-8, px-3, text-xs
- `md`: h-9, px-4, text-sm (default)
- `lg`: h-11, px-5, text-sm
- `icon`: h-9, w-9, p-0

**States:**
- Hover: background color darkens
- Active: scale-[0.98]
- Disabled: opacity-50, cursor-not-allowed
- Loading: spinner replaces icon, button disabled

#### Input Component

**File:** `apps/web/components/ui/input.tsx`

**Base Classes:**
- h-9, px-3, rounded-md, text-sm
- bg-surface, text-primary
- border border-input
- placeholder:text-tertiary
- hover:border-strong
- focus:border-focus, focus:shadow-focus
- disabled:bg-canvas, disabled:opacity-60

**Error State:**
- border-danger
- focus:border-danger
- focus:shadow-[0_0_0_3px_rgb(225_29_72_/_0.15)]

**Label:**
- text-sm, font-medium, text-primary
- Required asterisk: text-danger

**Helper Text:**
- text-xs, text-tertiary
- Error message: text-xs, text-danger

## Environment Variables

All variables from DOC1 §1.3 must be in `.env.example`:

```bash
# Database
DATABASE_URL="postgresql://webswiftai:password@localhost:5432/webswiftai_dev"
DIRECT_URL="postgresql://webswiftai:password@localhost:5432/webswiftai_dev"

# Redis
REDIS_URL="redis://localhost:6379"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="replace-with-generated-secret"

# API Server
API_PORT=4000
API_URL="http://localhost:4000"
API_INTERNAL_SECRET="replace-with-generated-secret"
JWT_SECRET="replace-with-generated-secret"
JWT_EXPIRES_IN="7d"
JWT_REFRESH_EXPIRES_IN="30d"

# AI Service
AI_SERVICE_PORT=4001
AI_SERVICE_SERVER_KEY="replace-with-generated-secret"

# Next.js Public
NEXT_PUBLIC_API_URL="http://localhost:4000"
NEXT_PUBLIC_APP_NAME="WebSwiftAI"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# (50+ more variables from DOC1 §1.3)
```

## Docker Compose Configuration

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: webswiftai
      POSTGRES_PASSWORD: password
      POSTGRES_DB: webswiftai_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U webswiftai']
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 5s
      timeout: 3s
      retries: 5

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile.dev
    ports:
      - "4000:4000"
    environment:
      DATABASE_URL: postgresql://webswiftai:password@postgres:5432/webswiftai_dev
      REDIS_URL: redis://redis:6379
      JWT_SECRET: dev-secret-change-in-production
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    volumes:
      - ./apps/api:/app/apps/api
      - /app/node_modules

  ai-service:
    build:
      context: .
      dockerfile: packages/ai-service/Dockerfile.dev
    ports:
      - "4001:4001"
    volumes:
      - ./packages/ai-service:/app/packages/ai-service
      - /app/node_modules

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile.dev
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:4000
      NEXTAUTH_URL: http://localhost:3000
      NEXTAUTH_SECRET: dev-secret-change-in-production
    depends_on:
      - api
    volumes:
      - ./apps/web:/app/apps/web
      - /app/node_modules

volumes:
  postgres_data:
  redis_data:
```

**Healthcheck note:** `postgres` and `redis` have healthcheck directives so `docker ps` shows `(healthy)` status. The `api` service uses `condition: service_healthy` so it will not start until both dependencies pass their healthchecks — preventing connection errors on startup.

## Security Considerations

1. **Password Storage**: bcrypt with cost factor 12
2. **JWT Expiry**: Access tokens 7 days, refresh tokens 30 days
3. **Token Blacklist**: Refresh tokens stored in Redis on logout
4. **CORS**: Configured to allow only NEXT_PUBLIC_APP_URL origin
5. **Rate Limiting**: Not implemented in Sprint 1 (Sprint 3)
6. **Input Validation**: All endpoints validate input with zod schemas
7. **SQL Injection**: Prevented by Prisma parameterized queries
8. **XSS**: React escapes all user input by default

## Testing Strategy

Sprint 1 focuses on manual testing. Automated tests are deferred to Sprint 2+.

**Manual Test Checklist:**
1. Register new user → verify user created in DB
2. Login with valid credentials → verify JWT returned
3. Login with invalid credentials → verify 401 error
4. Access /dashboard without auth → verify redirect to /login
5. Access /dashboard with valid JWT → verify dashboard renders
6. Logout → verify redirect to /login
7. Health check → verify 200 with db: ok, redis: ok
8. Docker compose up → verify all 5 services start without errors
9. pnpm turbo build → verify all packages compile
10. pnpm turbo lint → verify zero errors

## Performance Targets

- API response time: < 200ms for auth endpoints
- Database query time: < 50ms for user lookup
- Page load time: < 2s for login/register pages
- Docker startup time: < 30s for all services

## Deployment Notes

Sprint 1 is development-only. Production deployment is covered in Sprint 6 (DOC10).

**Development Workflow:**
1. Clone repository
2. Copy .env.example to .env
3. Run `pnpm install`
4. Run `docker compose up`
5. Run `npx prisma migrate dev` (in api container)
6. Run `npx prisma db seed` (in api container)
7. Access http://localhost:3000

## References

- DOC1: Architecture & Folder Structure
- DOC2: Database Schema
- DOC3: API Specification
- DOC8: Frontend Specification
- DOC9: Phase 1 Implementation Plan
- DOC11: File Structure
- DOC12: Module Tracker
- DOC13: Frontend Design & UI/UX Guide
- DOC14: Page Content & UI Sections Map
- DOC15: Stitch Design Index
