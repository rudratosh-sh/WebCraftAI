# DOCUMENT 2 — COMPLETE DATABASE SCHEMA (Prisma)

## 2.1 Database Choice: PostgreSQL 16

PostgreSQL over MySQL for these concrete reasons:
- UUID primary keys work natively (`gen_random_uuid()`) — projects use UUID PKs confirmed from migration scan
- `jsonb` columns with indexing — conversation_history, compacted_history, plan features, plugin configs all need queryable JSON
- Encrypted field pattern maps cleanly to `bytea` or `text` with application-layer AES-256-GCM
- `citext` extension for case-insensitive email lookups without lowercasing everywhere
- Row-level locking (`SELECT ... FOR UPDATE`) — confirmed needed in BuilderWebhookController for race condition prevention between `dispatchMessage` and `dispatchComplete`
- Better support for complex queries (CTEs, window functions) needed for admin analytics
- Prisma's PostgreSQL adapter is more mature than MySQL for JSON operations

## 2.2 Complete Prisma Schema

```prisma
// apps/api/prisma/schema.prisma
// WebSwiftAI — Complete Prisma Schema
// PostgreSQL 16

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

// ============================================================
// ENUMS
// ============================================================

enum UserRole {
  admin
  user
}

enum UserStatus {
  active
  suspended
  banned
}

enum SubscriptionStatus {
  pending
  active
  expired
  cancelled
}

enum TransactionStatus {
  pending
  completed
  failed
  refunded
}

enum TransactionType {
  subscription_new
  subscription_renewal
  refund
  adjustment
}

enum PaymentMethod {
  stripe
  paypal
  bank_transfer
  referral_credits
  manual
}

enum PluginStatus {
  active
  inactive
}

enum AiProviderType {
  openai
  anthropic
  grok
  deepseek
  zhipu
}

enum AiProviderStatus {
  active
  inactive
}

enum BuildStatus {
  idle
  queued
  running
  completed
  failed
  cancelled
}

enum BuilderStatus {
  active
  inactive
}

enum DomainVerificationStatus {
  pending
  verified
  failed
}

enum SslStatus {
  none
  provisioning
  active
  failed
}

enum ReferralStatus {
  pending
  converted
  credited
  invalid
}

enum ReferralCreditType {
  signup_bonus
  purchase_commission
  billing_redemption
  build_credit_conversion
  admin_adjustment
  refund_clawback
}

enum ProjectVisibility {
  public
  private
}

enum CronLogStatus {
  running
  success
  failed
}

enum DataExportStatus {
  pending
  processing
  completed
  failed
}

// ============================================================
// CORE SYSTEM
// ============================================================

model SystemSetting {
  id        Int      @id @default(autoincrement())
  key       String   @unique
  // Stored as text; application layer handles type coercion and encryption
  value     String?  @db.Text
  // "string" | "integer" | "boolean" | "json" | "encrypted_json"
  type      String   @default("string")
  group     String   // "general" | "email" | "ai" | "billing" | "auth" | "domains" | "gdpr" | "referral" | "integrations"
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([group])
  @@map("system_settings")
}

model Language {
  id         Int      @id @default(autoincrement())
  name       String   // "English"
  code       String   @unique // "en"
  nativeName String   // "English"
  flag       String?  // emoji or image path
  isActive   Boolean  @default(true)
  isRtl      Boolean  @default(false)
  isDefault  Boolean  @default(false)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@map("languages")
}

model AuditLog {
  id            Int      @id @default(autoincrement())
  userId        Int?
  user          User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  event         String   // "user.created" | "plan.updated" | "subscription.cancelled" etc.
  auditableType String   // "User" | "Project" | "Subscription"
  auditableId   String   // ID of the affected record
  oldValues     Json?
  newValues     Json?
  url           String?
  ipAddress     String?
  userAgent     String?
  createdAt     DateTime @default(now())

  @@index([userId])
  @@index([auditableType, auditableId])
  @@index([createdAt])
  @@map("audit_logs")
}

model CronLog {
  id          Int           @id @default(autoincrement())
  name        String        // "resetBuildCredits"
  class       String        // "ResetBuildCreditsJob"
  triggeredBy String        @default("cron") // "cron" | "manual"
  status      CronLogStatus
  message     String?       @db.Text
  error       String?       @db.Text
  startedAt   DateTime?
  finishedAt  DateTime?
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  @@index([name])
  @@index([status])
  @@map("cron_logs")
}

model SentryPendingReport {
  id        Int      @id @default(autoincrement())
  payload   Json
  createdAt DateTime @default(now())

  @@map("sentry_pending_reports")
}

// ============================================================
// USERS & AUTH
// ============================================================

model User {
  id                  Int       @id @default(autoincrement())
  name                String
  email               String    @unique
  emailVerifiedAt     DateTime?
  password            String    // bcrypt hash
  rememberToken       String?
  avatar              String?   // path in R2/S3
  role                UserRole  @default(user)
  status              UserStatus @default(active)
  locale              String?   @default("en")

  // Billing
  planId              Int?
  plan                Plan?     @relation(fields: [planId], references: [id], onDelete: SetNull)
  // DESIGNED: not in Webby source migrations. Added for Stripe Customer Portal integration.
  stripeCustomerId    String?   @unique @map("stripe_customer_id") // for Stripe customer portal

  // Build credits
  buildCredits        BigInt    @default(0)
  creditsResetAt      DateTime?

  // Referral
  referralCreditBalance Decimal @default(0) @db.Decimal(10, 2)
  referredByUserId    Int?
  referredByUser      User?     @relation("UserReferrals", fields: [referredByUserId], references: [id], onDelete: SetNull)
  referredUsers       User[]    @relation("UserReferrals")
  referralCodeIdUsed  Int?
  referralCodeUsed    ReferralCode? @relation("UsedReferralCode", fields: [referralCodeIdUsed], references: [id], onDelete: SetNull)

  createdAt           DateTime  @default(now())
  updatedAt           DateTime  @updatedAt

  // Relations
  projects            Project[]
  subscriptions       Subscription[]
  transactions        Transaction[]
  aiSettings          UserAiSettings?
  notifications       UserNotification[]
  referralCode        ReferralCode?      @relation("OwnedReferralCode")
  referrals           Referral[]         @relation("ReferrerReferrals")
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

model UserAiSettings {
  id                Int      @id @default(autoincrement())
  userId            Int      @unique
  user              User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  preferredProvider String   @default("system") // "system" | "openai" | "anthropic" | "grok" | "deepseek" | "zhipu"
  preferredModel    String?

  // Encrypted API keys — application-layer AES-256-GCM, stored as base64 string
  openaiApiKey      String?  @db.Text
  anthropicApiKey   String?  @db.Text
  grokApiKey        String?  @db.Text
  deepseekApiKey    String?  @db.Text
  zhipuApiKey       String?  @db.Text

  // Sound settings
  soundsEnabled     Boolean  @default(true)
  soundStyle        String   @default("minimal") // "minimal" | "playful" | "retro" | "sci-fi"
  soundVolume       Int      @default(50) // 0-100

  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@map("user_ai_settings")
}

model UserConsent {
  id          Int       @id @default(autoincrement())
  userId      Int
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  type        String    // "cookies" | "marketing" | "analytics"
  consented   Boolean
  consentedAt DateTime?
  ipAddress   String?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@unique([userId, type])
  @@map("user_consents")
}

model DataExportRequest {
  id          Int              @id @default(autoincrement())
  userId      Int
  user        User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  status      DataExportStatus @default(pending)
  downloadUrl String?
  expiresAt   DateTime?
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt

  @@index([userId])
  @@map("data_export_requests")
}

model AccountDeletionRequest {
  id                  Int       @id @default(autoincrement())
  userId              Int       @unique
  user                User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  scheduledDeletionAt DateTime
  cancellationToken   String?   @unique
  cancelledAt         DateTime?
  createdAt           DateTime  @default(now())
  updatedAt           DateTime  @updatedAt

  @@map("account_deletion_requests")
}

// ============================================================
// PLANS & BILLING
// ============================================================

model Plan {
  id          Int      @id @default(autoincrement())
  name        String
  slug        String   @unique
  description String?  @db.Text
  price       Decimal  @default(0) @db.Decimal(10, 2)
  // "monthly" | "yearly" | "lifetime"
  billingPeriod String @default("monthly")

  // Display features (marketing copy, not enforced)
  features    Json?    // string[]

  isActive    Boolean  @default(true)
  isPopular   Boolean  @default(false)
  sortOrder   Int      @default(0)

  // AI configuration
  aiProviderId          Int?
  aiProvider            AiProvider? @relation("PrimaryProvider", fields: [aiProviderId], references: [id], onDelete: SetNull)
  fallbackAiProviderIds Json?       // int[] — ordered fallback list
  builderId             Int?
  builder               Builder?    @relation(fields: [builderId], references: [id], onDelete: SetNull)

  // Enforced limits
  monthlyBuildCredits   BigInt   @default(0)  // -1 = unlimited
  allowUserAiApiKey     Boolean  @default(false)
  maxProjects           Int?     // null = unlimited

  // Subdomain
  enableSubdomains          Boolean @default(false)
  maxSubdomainsPerUser      Int?

  // Privacy
  allowPrivateVisibility    Boolean @default(false)

  // Custom domains
  enableCustomDomains       Boolean @default(false)
  maxCustomDomainsPerUser   Int?

  // Firebase
  enableFirebase            Boolean @default(false)
  allowUserFirebaseConfig   Boolean @default(false)

  // File storage
  enableFileStorage         Boolean @default(false)
  maxStorageMb              BigInt?  @db.BigInt
  maxFileSizeMb             Int      @default(10)
  allowedFileTypes          Json?    // string[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  users         User[]
  subscriptions Subscription[]
  templates     PlanTemplate[]

  @@map("plans")
}

model Subscription {
  id                     Int                @id @default(autoincrement())
  userId                 Int
  user                   User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  planId                 Int
  plan                   Plan               @relation(fields: [planId], references: [id])
  status                 SubscriptionStatus @default(pending)
  amount                 Decimal            @db.Decimal(10, 2)
  paymentMethod          PaymentMethod?
  // DESIGNED: not in Webby source. Added to track which payment plugin processed this subscription.
  gateway                String?   @map("gateway")
  externalSubscriptionId String?
  billingInfo            Json?
  approvedById           Int?
  approvedAt             DateTime?
  adminNotes             String?            @db.Text
  paymentProof           String?            // file path in R2
  startsAt               DateTime?
  renewalAt              DateTime?
  endsAt                 DateTime?
  cancelledAt            DateTime?
  metadata               Json?
  createdAt              DateTime           @default(now())
  updatedAt              DateTime           @updatedAt

  transactions Transaction[]

  @@index([userId, status])
  @@index([status])
  @@index([renewalAt])
  @@index([externalSubscriptionId])
  @@map("subscriptions")
}

model Transaction {
  id                    Int               @id @default(autoincrement())
  transactionId         String            @unique // internal ID
  externalTransactionId String?
  userId                Int
  user                  User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  subscriptionId        Int?
  subscription          Subscription?     @relation(fields: [subscriptionId], references: [id], onDelete: SetNull)
  amount                Decimal           @db.Decimal(10, 2)
  currency              String            @default("USD") @db.Char(3)
  status                TransactionStatus @default(pending)
  type                  TransactionType
  paymentMethod         PaymentMethod
  transactionDate       DateTime
  metadata              Json?
  processedById         Int?
  notes                 String?           @db.Text
  createdAt             DateTime          @default(now())
  updatedAt             DateTime          @updatedAt

  referrals Referral[]

  @@index([userId, status])
  @@index([status])
  @@index([type])
  @@index([externalTransactionId])
  @@index([transactionDate])
  @@map("transactions")
}

model Plugin {
  id          Int          @id @default(autoincrement())
  name        String
  slug        String       @unique
  type        String       // "payment_gateway" | "feature"
  class       String       // fully qualified class/module path
  version     String
  status      PluginStatus @default(inactive)
  // Encrypted JSON for sensitive config (API keys etc.)
  config      String?      @db.Text
  metadata    Json?        // plugin.json manifest contents
  migrations  Json?        // migration history
  installedAt DateTime     @default(now())
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  @@index([type, status])
  @@map("plugins")
}

// ============================================================
// AI PROVIDERS & BUILDERS
// ============================================================

model AiProvider {
  id              Int              @id @default(autoincrement())
  name            String
  type            AiProviderType
  // Encrypted JSON: { api_key: string }
  credentials     String?          @db.Text
  // { base_url, default_model, max_tokens, summarizer_max_tokens }
  config          Json?
  availableModels Json?            // string[]
  // Per-model credit cost: { "gpt-4o": 5, "claude-3-5-sonnet-20241022": 3, "gpt-4o-mini": 1 }
  // creditsPerBuild is deducted from user.buildCredits on build complete.
  // If a model is not listed, defaults to 1 credit per build.
  modelPricing    Json?
  status          AiProviderStatus @default(active)
  isDefault       Boolean          @default(false)
  lastUsedAt      DateTime?
  totalRequests   Int              @default(0)
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt

  plans           Plan[]           @relation("PrimaryProvider")
  buildCreditUsage BuildCreditUsage[]

  @@index([type])
  @@index([status])
  @@index([isDefault])
  @@map("ai_providers")
}

model Builder {
  id              Int           @id @default(autoincrement())
  name            String
  url             String        // base URL e.g. "http://ai-service:4001"
  port            Int           @default(4001)
  serverKey       String        @unique // X-Server-Key secret
  status          BuilderStatus @default(active)
  maxIterations   Int           @default(20) @db.SmallInt
  lastTriggeredAt DateTime?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  plans Plan[]

  @@map("builders")
}

model BuildCreditUsage {
  id             Int        @id @default(autoincrement())
  userId         Int
  user           User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  projectId      String?    // UUID
  project        Project?   @relation(fields: [projectId], references: [id], onDelete: SetNull)
  aiProviderId   Int?
  aiProvider     AiProvider? @relation(fields: [aiProviderId], references: [id], onDelete: SetNull)
  model          String
  promptTokens   Int        @default(0)
  completionTokens Int      @default(0)
  totalTokens    Int        @default(0)
  estimatedCost  Decimal    @default(0) @db.Decimal(10, 6)
  action         String?    // "build" | "chat" | "suggestions"
  usedOwnApiKey  Boolean    @default(false)
  builderEventId String?   @unique @map("builder_event_id")  // session ID from AI service
  createdAt      DateTime   @default(now())

  @@index([userId, createdAt])
  @@index([projectId])
  @@map("build_credit_usage")
}

// ============================================================
// PROJECTS
// ============================================================

model Project {
  id            String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId        Int
  user          User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  templateId    Int?
  template      Template?   @relation(fields: [templateId], references: [id], onDelete: SetNull)

  name          String
  description   String?     @db.Text
  initialPrompt String?     @db.Text
  thumbnail     String?     // R2/S3 path
  isPublic      Boolean     @default(false)
  isStarred     Boolean     @default(false)
  lastViewedAt  DateTime?

  // Build state
  builderId       Int?
  builder         Builder?  @relation(fields: [builderId], references: [id], onDelete: SetNull)
  buildSessionId  String?   // active session ID in AI service
  buildStatus     BuildStatus @default(idle)
  buildPath       String?   // R2/S3 path to built ZIP
  buildStartedAt  DateTime?
  buildCompletedAt DateTime?

  // Conversation
  conversationHistory Json?  // full history: [{role, content, timestamp}]
  compactedHistory    Json?  // summarized older turns
  estimatedTokens     Int    @default(0)

  // Publishing
  subdomain           String?  @unique @db.VarChar(63)
  publishedTitle      String?
  publishedDescription String? @db.VarChar(150)
  publishedVisibility ProjectVisibility @default(public)
  shareImage          String?
  publishedAt         DateTime?
  customDomain        String?  @unique @db.VarChar(255)
  customDomainVerified Boolean @default(false)
  customDomainSslStatus SslStatus?
  customDomainVerifiedAt DateTime?

  // Firebase
  firebaseConfig              String?  @db.Text // encrypted JSON
  usesSystemFirebase          Boolean  @default(true)
  firebaseAdminServiceAccount String?  @db.Text // encrypted JSON

  // Storage
  storageUsedBytes BigInt @default(0) @db.BigInt

  // Config
  themePreset       String?
  apiToken          String?  // for project API access from generated apps
  customInstructions String? @db.VarChar(500)

  deletedAt DateTime?
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  // Relations
  files           ProjectFile[]
  shares          ProjectShare[]
  buildCreditUsage BuildCreditUsage[]

  @@index([userId])
  @@index([buildStatus])
  @@index([subdomain])
  @@index([customDomain])
  @@index([publishedAt])
  @@index([deletedAt])
  @@map("projects")
}

model ProjectFile {
  id               Int      @id @default(autoincrement())
  projectId        String   @db.Uuid
  project          Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  filename         String
  originalFilename String
  path             String   // storage path
  mimeType         String
  size             BigInt   @db.BigInt
  // "dashboard" | "app" (uploaded via dashboard UI vs generated app API)
  source           String   @default("dashboard")
  checksum         String?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  @@index([projectId, path])
  @@map("project_files")
}

model ProjectShare {
  id         Int      @id @default(autoincrement())
  projectId  String   @db.Uuid
  project    Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  userId     Int
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  // "view" | "edit" | "admin"
  permission String   @default("view")
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@unique([projectId, userId])
  @@map("project_shares")
}

// ============================================================
// TEMPLATES
// ============================================================

model Template {
  id           Int      @id @default(autoincrement())
  name         String
  slug         String   @unique
  description  String?  @db.Text
  previewImage String?  // R2/S3 path
  keywords     Json?    // string[] — for template classifier
  isSystem     Boolean  @default(false)
  isActive     Boolean  @default(true)
  sortOrder    Int      @default(0)
  // DESIGNED: not in Webby source migrations. Added to store template page/section tree.
  structure    Json?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  projects Project[]
  plans    PlanTemplate[]

  @@map("templates")
}

model PlanTemplate {
  planId     Int
  plan       Plan     @relation(fields: [planId], references: [id], onDelete: Cascade)
  templateId Int
  template   Template @relation(fields: [templateId], references: [id], onDelete: Cascade)

  @@id([planId, templateId])
  @@map("plan_template")
}

// ============================================================
// REFERRAL SYSTEM
// ============================================================

model ReferralCode {
  id                Int      @id @default(autoincrement())
  userId            Int      @unique
  user              User     @relation("OwnedReferralCode", fields: [userId], references: [id], onDelete: Cascade)
  code              String   @unique @db.VarChar(20)
  slug              String?  @unique @db.VarChar(50) // custom vanity slug
  isActive          Boolean  @default(true)
  totalClicks       Int      @default(0)
  totalSignups      Int      @default(0)
  totalConversions  Int      @default(0)
  totalEarnings     Decimal  @default(0) @db.Decimal(12, 2)
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  referrals    Referral[]
  usedByUsers  User[]     @relation("UsedReferralCode")

  @@index([userId, isActive])
  @@map("referral_codes")
}

model Referral {
  id             Int            @id @default(autoincrement())
  referrerId     Int
  referrer       User           @relation("ReferrerReferrals", fields: [referrerId], references: [id], onDelete: Cascade)
  refereeId      Int            @unique // one referral per user
  referralCodeId Int
  referralCode   ReferralCode   @relation(fields: [referralCodeId], references: [id], onDelete: Cascade)
  status         ReferralStatus @default(pending)
  ipAddress      String?        @db.VarChar(45)
  userAgent      String?
  convertedAt    DateTime?
  creditedAt     DateTime?
  transactionId  Int?
  transaction    Transaction?   @relation(fields: [transactionId], references: [id], onDelete: SetNull)
  commissionAmount Decimal?     @db.Decimal(10, 2)
  createdAt      DateTime       @default(now())
  updatedAt      DateTime       @updatedAt

  creditTransactions ReferralCreditTransaction[]

  @@index([referrerId, status])
  @@index([status, createdAt])
  @@map("referrals")
}

model ReferralCreditTransaction {
  id           Int                @id @default(autoincrement())
  userId       Int
  referralId   Int?
  referral     Referral?          @relation(fields: [referralId], references: [id], onDelete: SetNull)
  amount       Decimal            @db.Decimal(10, 2)
  balanceAfter Decimal            @db.Decimal(10, 2)
  type         ReferralCreditType
  description  String?
  metadata     Json?
  createdAt    DateTime           @default(now())

  @@index([userId, createdAt])
  @@index([type])
  @@map("referral_credit_transactions")
}

// ============================================================
// NOTIFICATIONS
// ============================================================

model UserNotification {
  id        Int       @id @default(autoincrement())
  userId    Int
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      String    // "build_complete" | "build_failed" | "subscription_activated" | etc.
  title     String
  message   String    @db.Text
  data      Json?
  actionUrl String?
  readAt    DateTime?
  createdAt DateTime  @default(now())

  @@index([userId, readAt])
  @@index([userId, createdAt])
  @@map("user_notifications")
}

// ============================================================
// LANDING PAGE BUILDER
// ============================================================

model LandingSection {
  id        Int      @id @default(autoincrement())
  // "hero" | "features" | "pricing" | "testimonials" | "faq" | "cta" | "stats"
  type      String   @unique @db.VarChar(50)
  sortOrder Int      @default(0)
  isEnabled Boolean  @default(true)
  settings  Json?    // section-level config (background color, layout variant, etc.)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  contents LandingContent[]
  items    LandingItem[]

  @@map("landing_sections")
}

model LandingContent {
  id        Int            @id @default(autoincrement())
  sectionId Int
  section   LandingSection @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  locale    String         @db.VarChar(10)
  field     String         @db.VarChar(100) // "headline" | "subheadline" | "cta_text"
  value     String?        @db.Text
  createdAt DateTime       @default(now())
  updatedAt DateTime       @updatedAt

  @@unique([sectionId, locale, field])
  @@index([sectionId, locale])
  @@map("landing_contents")
}

model LandingItem {
  id        Int            @id @default(autoincrement())
  sectionId Int
  section   LandingSection @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  locale    String         @db.VarChar(10)
  itemKey   String         @db.Char(36) // UUID format for stable references
  sortOrder Int            @default(0)
  isEnabled Boolean        @default(true)
  data      Json           // item content varies by section type
  createdAt DateTime       @default(now())
  updatedAt DateTime       @updatedAt

  @@unique([sectionId, locale, itemKey])
  @@index([sectionId, locale])
  @@map("landing_items")
}
```

## 2.3 Index Strategy

Beyond the indexes declared in the schema above, here's the reasoning for each critical lookup pattern:

**users**
- `email` — login lookup, must be unique and fast
- `role` — admin panel filters users by role
- `status` — admin panel filters by active/suspended/banned
- `planId` — subscription management queries

**projects**
- `[userId]` — every project list query filters by user
- `buildStatus` — stale session detection queries `WHERE buildStatus = 'running'`
- `subdomain` — unique, used on every published site request
- `customDomain` — unique, used on every custom domain request
- `publishedAt` — public project discovery sorted by publish date
- `deletedAt` — soft delete filter on every query (`WHERE deletedAt IS NULL`)

**build_credit_usage**
- `[userId, createdAt]` — usage history queries always filter by user + date range
- `projectId` — per-project usage breakdown

**subscriptions**
- `[userId, status]` — "get user's active subscription" is the most common query
- `renewalAt` — daily cron scans for subscriptions due for renewal

**transactions**
- `[userId, status]` — billing history page
- `externalTransactionId` — webhook lookup by gateway transaction ID

**referrals**
- `[referrerId, status]` — referral dashboard
- `refereeId` — unique, prevents duplicate referrals

**user_notifications**
- `[userId, readAt]` — unread count badge (WHERE readAt IS NULL)
- `[userId, createdAt]` — notification list sorted by date

**audit_logs**
- `[auditableType, auditableId]` — "show all changes to this resource"
- `createdAt` — pruning cron deletes old entries by date

## 2.4 Seed Data

```typescript
// apps/api/prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // ── Admin User ──────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@webswiftai.local' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@webswiftai.local',
      password: adminPassword,
      role: 'admin',
      status: 'active',
      emailVerifiedAt: new Date(),
    },
  });

  // ── AI Provider: OpenAI ─────────────────────────────────────
  const openai = await prisma.aiProvider.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'OpenAI',
      type: 'openai',
      config: {
        base_url: 'https://api.openai.com/v1',
        default_model: 'gpt-5.2',
        max_tokens: 8192,
        summarizer_max_tokens: 1500,
      },
      availableModels: ['gpt-5.2', 'gpt-5.1', 'gpt-5-mini', 'gpt-4.1', 'gpt-4.1-mini'],
      status: 'active',
      isDefault: true,
    },
  });

  // ── AI Provider: Anthropic ──────────────────────────────────
  const anthropic = await prisma.aiProvider.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Anthropic',
      type: 'anthropic',
      config: {
        base_url: 'https://api.anthropic.com',
        default_model: 'claude-sonnet-4-5',
        max_tokens: 8192,
        summarizer_max_tokens: 1500,
      },
      availableModels: ['claude-opus-4-5', 'claude-sonnet-4-5', 'claude-haiku-4-5'],
      status: 'active',
      isDefault: false,
    },
  });

  // ── Builder Config ──────────────────────────────────────────
  const builder = await prisma.builder.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Default Builder',
      url: process.env.AI_SERVICE_URL ?? 'http://localhost:4001',
      port: 4001,
      serverKey: process.env.AI_SERVICE_SERVER_KEY ?? 'dev-server-key',
      status: 'active',
      maxIterations: 20,
    },
  });

  // ── Plans ───────────────────────────────────────────────────
  const freePlan = await prisma.plan.upsert({
    where: { slug: 'free' },
    update: {},
    create: {
      name: 'Free',
      slug: 'free',
      description: 'Get started with AI website building',
      price: 0,
      billingPeriod: 'monthly',
      features: ['3 projects', '50,000 build credits/month', 'Subdomain hosting'],
      isActive: true,
      isPopular: false,
      sortOrder: 1,
      aiProviderId: openai.id,
      builderId: builder.id,
      monthlyBuildCredits: 50000,
      allowUserAiApiKey: false,
      maxProjects: 3,
      enableSubdomains: true,
      maxSubdomainsPerUser: 3,
      allowPrivateVisibility: false,
      enableCustomDomains: false,
      enableFirebase: false,
      enableFileStorage: false,
    },
  });

  const proPlan = await prisma.plan.upsert({
    where: { slug: 'pro' },
    update: {},
    create: {
      name: 'Pro',
      slug: 'pro',
      description: 'For serious builders',
      price: 29,
      billingPeriod: 'monthly',
      features: ['Unlimited projects', '500,000 build credits/month', 'Custom domains', 'Firebase integration', 'Own API key'],
      isActive: true,
      isPopular: true,
      sortOrder: 2,
      aiProviderId: openai.id,
      builderId: builder.id,
      monthlyBuildCredits: 500000,
      allowUserAiApiKey: true,
      maxProjects: null,
      enableSubdomains: true,
      maxSubdomainsPerUser: null,
      allowPrivateVisibility: true,
      enableCustomDomains: true,
      maxCustomDomainsPerUser: 5,
      enableFirebase: true,
      allowUserFirebaseConfig: false,
      enableFileStorage: true,
      maxStorageMb: BigInt(1024),
      maxFileSizeMb: 10,
      allowedFileTypes: ['image/*', 'application/pdf', 'video/*'],
    },
  });

  const businessPlan = await prisma.plan.upsert({
    where: { slug: 'business' },
    update: {},
    create: {
      name: 'Business',
      slug: 'business',
      description: 'For agencies and power users',
      price: 99,
      billingPeriod: 'monthly',
      features: ['Unlimited everything', '2,000,000 build credits/month', 'Custom Firebase', 'Priority support'],
      isActive: true,
      isPopular: false,
      sortOrder: 3,
      aiProviderId: anthropic.id,
      builderId: builder.id,
      monthlyBuildCredits: BigInt(2000000),
      allowUserAiApiKey: true,
      maxProjects: null,
      enableSubdomains: true,
      maxSubdomainsPerUser: null,
      allowPrivateVisibility: true,
      enableCustomDomains: true,
      maxCustomDomainsPerUser: null,
      enableFirebase: true,
      allowUserFirebaseConfig: true,
      enableFileStorage: true,
      maxStorageMb: BigInt(10240),
      maxFileSizeMb: 50,
      allowedFileTypes: ['*'],
    },
  });

  // ── Templates ───────────────────────────────────────────────
  const templates = [
    { name: 'Blank', slug: 'blank', description: 'Start from scratch', isSystem: true, sortOrder: 1 },
    { name: 'Landing Page', slug: 'landing-page', description: 'Marketing landing page', isSystem: true, sortOrder: 2 },
    { name: 'Portfolio', slug: 'portfolio', description: 'Personal portfolio', isSystem: true, sortOrder: 3 },
    { name: 'SaaS Dashboard', slug: 'saas-dashboard', description: 'SaaS product dashboard', isSystem: true, sortOrder: 4 },
    { name: 'E-commerce', slug: 'ecommerce', description: 'Online store', isSystem: true, sortOrder: 5 },
  ];

  for (const t of templates) {
    await prisma.template.upsert({
      where: { slug: t.slug },
      update: {},
      create: { ...t, isActive: true },
    });
  }

  // ── System Settings Defaults ────────────────────────────────
  const defaults = [
    { key: 'app_name', value: 'WebSwiftAI', type: 'string', group: 'general' },
    { key: 'app_url', value: 'http://localhost:3000', type: 'string', group: 'general' },
    { key: 'registration_enabled', value: 'true', type: 'boolean', group: 'auth' },
    { key: 'email_verification_required', value: 'true', type: 'boolean', group: 'auth' },
    { key: 'default_ai_provider_id', value: String(openai.id), type: 'integer', group: 'ai' },
    { key: 'credits_reset_day', value: '1', type: 'integer', group: 'ai' },
    { key: 'referral_enabled', value: 'false', type: 'boolean', group: 'referral' },
    { key: 'referral_credits_per_signup', value: '0', type: 'integer', group: 'referral' },
    { key: 'referral_commission_percent', value: '20', type: 'integer', group: 'referral' },
    { key: 'project_trash_days', value: '30', type: 'integer', group: 'general' },
    { key: 'audit_log_retention_days', value: '90', type: 'integer', group: 'gdpr' },
    { key: 'cookie_consent_enabled', value: 'true', type: 'boolean', group: 'gdpr' },
    { key: 'account_deletion_grace_days', value: '7', type: 'integer', group: 'gdpr' },
  ];

  for (const s of defaults) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // ── Languages ───────────────────────────────────────────────
  const languages = [
    { name: 'English', code: 'en', nativeName: 'English', flag: '🇺🇸', isDefault: true },
    { name: 'Spanish', code: 'es', nativeName: 'Español', flag: '🇪🇸' },
    { name: 'French', code: 'fr', nativeName: 'Français', flag: '🇫🇷' },
    { name: 'German', code: 'de', nativeName: 'Deutsch', flag: '🇩🇪' },
    { name: 'Portuguese', code: 'pt', nativeName: 'Português', flag: '🇧🇷' },
    { name: 'Arabic', code: 'ar', nativeName: 'العربية', flag: '🇸🇦', isRtl: true },
    { name: 'Chinese', code: 'zh', nativeName: '中文', flag: '🇨🇳' },
    { name: 'Japanese', code: 'ja', nativeName: '日本語', flag: '🇯🇵' },
    { name: 'Russian', code: 'ru', nativeName: 'Русский', flag: '🇷🇺' },
    { name: 'Indonesian', code: 'id', nativeName: 'Bahasa Indonesia', flag: '🇮🇩' },
  ];

  for (const lang of languages) {
    await prisma.language.upsert({
      where: { code: lang.code },
      update: {},
      create: { ...lang, isActive: true, isRtl: lang.isRtl ?? false, isDefault: lang.isDefault ?? false },
    });
  }

  // ── Plugins (pre-registered, inactive until configured) ─────
  const plugins = [
    {
      name: 'Stripe',
      slug: 'stripe',
      type: 'payment_gateway',
      class: 'gateways/stripe/stripe.plugin',
      version: '1.0.0',
      status: 'inactive' as const,
      metadata: { description: 'Accept payments via Stripe', configSchema: [
        { name: 'publishable_key', label: 'Publishable Key', type: 'text', required: true },
        { name: 'secret_key', label: 'Secret Key', type: 'password', required: true, sensitive: true },
        { name: 'webhook_secret', label: 'Webhook Secret', type: 'password', required: true, sensitive: true },
      ]},
    },
    {
      name: 'PayPal',
      slug: 'paypal',
      type: 'payment_gateway',
      class: 'gateways/paypal/paypal.plugin',
      version: '1.0.0',
      status: 'inactive' as const,
      metadata: { description: 'Accept payments via PayPal', configSchema: [
        { name: 'client_id', label: 'Client ID', type: 'text', required: true },
        { name: 'client_secret', label: 'Client Secret', type: 'password', required: true, sensitive: true },
        { name: 'mode', label: 'Mode', type: 'select', options: ['sandbox', 'live'], default: 'sandbox' },
      ]},
    },
    {
      name: 'Bank Transfer',
      slug: 'bank_transfer',
      type: 'payment_gateway',
      class: 'gateways/bank-transfer/bankTransfer.plugin',
      version: '1.0.0',
      status: 'inactive' as const,
      metadata: { description: 'Accept manual bank transfer payments', configSchema: [
        { name: 'bank_name', label: 'Bank Name', type: 'text', required: true },
        { name: 'account_number', label: 'Account Number', type: 'text', required: true },
        { name: 'instructions', label: 'Payment Instructions', type: 'textarea', required: true },
      ]},
    },
  ];

  for (const plugin of plugins) {
    await prisma.plugin.upsert({
      where: { slug: plugin.slug },
      update: {},
      create: plugin,
    });
  }

  console.log('Seed complete.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

[IMPLEMENTATION NOTE] Run seed with `npx prisma db seed`. Add `"prisma": { "seed": "ts-node prisma/seed.ts" }` to `apps/api/package.json`. The seed is idempotent — safe to run multiple times.
