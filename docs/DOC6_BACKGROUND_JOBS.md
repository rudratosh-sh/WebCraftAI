# DOCUMENT 6 — BACKGROUND JOBS SPEC (BullMQ)

## 6.1 Queue Architecture

All jobs run via BullMQ backed by Redis. The Express API process hosts both the HTTP server and the BullMQ workers — no separate worker process needed for Phase 1.

```typescript
// apps/api/src/jobs/queues.ts
import { Queue, Worker, QueueScheduler } from 'bullmq';
import { redis } from '../lib/redis';

const connection = redis;

export const queues = {
  builds:        new Queue('builds',        { connection }),
  scheduled:     new Queue('scheduled',     { connection }),
  notifications: new Queue('notifications', { connection }),
  maintenance:   new Queue('maintenance',   { connection }),
};
```

```typescript
// apps/api/src/jobs/scheduler.ts — sets up all cron schedules on startup
import { queues } from './queues';

export async function setupScheduler() {
  // Remove existing repeatable jobs to avoid duplicates on restart
  for (const queue of Object.values(queues)) {
    const repeatables = await queue.getRepeatableJobs();
    for (const job of repeatables) await queue.removeRepeatableByKey(job.key);
  }

  await queues.scheduled.add('checkStaleSessions',   {}, { repeat: { pattern: '*/5 * * * *'   } });
  await queues.scheduled.add('cleanWorkspaces',      {}, { repeat: { pattern: '0 * * * *'      } });
  await queues.scheduled.add('manageSubscriptions',  {}, { repeat: { pattern: '0 2 * * *'      } });
  await queues.scheduled.add('provisionSsl',         {}, { repeat: { pattern: '*/30 * * * *'   } });
  await queues.scheduled.add('pruneAuditLogs',       {}, { repeat: { pattern: '0 3 * * 0'      } });
  await queues.scheduled.add('pruneCronLogs',        {}, { repeat: { pattern: '0 3 * * 1'      } });
  await queues.scheduled.add('pruneDataExports',     {}, { repeat: { pattern: '0 4 * * *'      } });
  await queues.scheduled.add('purgeOldProjects',     {}, { repeat: { pattern: '0 5 * * *'      } });
  await queues.scheduled.add('resetBuildCredits',    {}, { repeat: { pattern: '0 0 1 * *'      } });
  await queues.scheduled.add('sendRenewalReminders', {}, { repeat: { pattern: '0 9 * * *'      } });
  await queues.scheduled.add('flushSentryReports',   {}, { repeat: { pattern: '*/5 * * * *'    } });
  await queues.scheduled.add('refreshInternalAiContent', {}, { repeat: { pattern: '0 5,12,17 * * *' } });
}
```

## 6.2 Job Definitions

### checkStaleSessions
Queue: `scheduled` | Cron: every 5 min | Priority: 2 | Attempts: 1 | Timeout: 60s

```typescript
// Finds projects with buildStatus='running' that haven't had activity in 30 min
// Calls GET /api/status/:sessionId on the AI service to confirm
// If session is gone or timed out: marks project buildStatus='failed', emits error event
export async function checkStaleSessionsJob() {
  const cutoff = new Date(Date.now() - 30 * 60 * 1000);
  const stale = await prisma.project.findMany({
    where: { buildStatus: 'running', buildStartedAt: { lt: cutoff } },
    include: { builder: true },
  });
  for (const project of stale) {
    if (!project.builder || !project.buildSessionId) continue;
    try {
      const res = await fetch(`${project.builder.url}/api/status/${project.buildSessionId}`, {
        headers: { 'X-Server-Key': project.builder.serverKey },
      });
      const status = await res.json() as { status: string };
      if (status.status === 'running') continue; // still alive
    } catch { /* AI service unreachable */ }
    await prisma.project.update({
      where: { id: project.id },
      data: { buildStatus: 'failed', buildCompletedAt: new Date() },
    });
    io.to(`session:${project.buildSessionId}`).emit('builder:error', {
      sessionId: project.buildSessionId,
      error: 'Build session timed out',
    });
  }
}
```

### cleanBuilderWorkspaces
Queue: `maintenance` | Cron: every hour | Priority: 5 | Attempts: 2 | Timeout: 120s

```typescript
// Gets list of workspace IDs from AI service
// Compares against projects in DB that are still active
// Deletes workspaces for projects that are deleted or completed > 7 days ago
export async function cleanWorkspacesJob() {
  const builders = await prisma.builder.findMany({ where: { status: 'active' } });
  for (const builder of builders) {
    const res = await fetch(`${builder.url}/api/workspaces`, {
      headers: { 'X-Server-Key': builder.serverKey },
    });
    const { workspace_ids } = await res.json() as { workspace_ids: string[] };
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const toDelete = [];
    for (const id of workspace_ids) {
      const project = await prisma.project.findUnique({ where: { id } });
      if (!project || project.deletedAt || (project.buildCompletedAt && project.buildCompletedAt < cutoff)) {
        toDelete.push(id);
      }
    }
    if (toDelete.length > 0) {
      await fetch(`${builder.url}/api/cleanup-workspaces`, {
        method: 'POST',
        headers: { 'X-Server-Key': builder.serverKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace_ids: toDelete }),
      });
    }
  }
}
```

### manageSubscriptions
Queue: `scheduled` | Cron: daily 2am | Priority: 3 | Attempts: 3 | Timeout: 300s

```typescript
// 1. Find subscriptions where renewalAt <= now and status=active
//    → For Stripe/PayPal: check gateway for actual status, update DB
//    → For manual/bank_transfer: mark expired if past renewalAt + grace period
// 2. Find subscriptions where endsAt <= now → mark expired
// 3. For expired subscriptions: downgrade user to free plan, send expiry email
export async function manageSubscriptionsJob() {
  const now = new Date();
  const expired = await prisma.subscription.findMany({
    where: { status: 'active', endsAt: { lte: now } },
    include: { user: true, plan: true },
  });
  for (const sub of expired) {
    await prisma.subscription.update({ where: { id: sub.id }, data: { status: 'expired' } });
    const freePlan = await prisma.plan.findFirst({ where: { slug: 'free', isActive: true } });
    if (freePlan) {
      await prisma.user.update({ where: { id: sub.userId }, data: { planId: freePlan.id } });
    }
    await emailService.sendSubscriptionExpired(sub.user, sub.plan);
    await notificationService.create(sub.userId, 'subscription_expired',
      'Subscription Expired', `Your ${sub.plan.name} plan has expired.`);
  }
}
```

### resetBuildCredits
Queue: `scheduled` | Cron: 1st of every month at midnight | Priority: 2 | Attempts: 3 | Timeout: 600s

```typescript
// Resets build_credits for all users with active subscriptions
// Sets credits = plan.monthlyBuildCredits
// Emits user:credits_updated Socket.io event
export async function resetBuildCreditsJob() {
  const activeUsers = await prisma.user.findMany({
    where: { subscriptions: { some: { status: 'active' } } },
    include: { plan: true },
  });
  for (const user of activeUsers) {
    if (!user.plan) continue;
    const newCredits = user.plan.monthlyBuildCredits;
    await prisma.user.update({
      where: { id: user.id },
      data: { buildCredits: newCredits, creditsResetAt: new Date() },
    });
    io.to(`user:${user.id}`).emit('user:credits_updated', {
      remaining: Number(newCredits),
      monthlyLimit: Number(user.plan.monthlyBuildCredits),
      isUnlimited: user.plan.monthlyBuildCredits === BigInt(-1),
      usingOwnKey: false,
    });
  }
}
```

### processAccountDeletion
Queue: `maintenance` | Triggered: cron daily 5am | Priority: 1 | Attempts: 2 | Timeout: 300s

```typescript
// Finds AccountDeletionRequests where scheduledDeletionAt <= now and cancelledAt IS NULL
// For each: delete all user data (projects, files, subscriptions), then delete user
// Sends final confirmation email before deletion
export async function processAccountDeletionJob() {
  const due = await prisma.accountDeletionRequest.findMany({
    where: { scheduledDeletionAt: { lte: new Date() }, cancelledAt: null },
    include: { user: true },
  });
  for (const req of due) {
    // Delete R2 files, cancel Stripe subscriptions, then delete user (cascades in DB)
    await storageService.deleteUserFiles(req.userId);
    await subscriptionService.cancelAllForUser(req.userId);
    await emailService.sendAccountDeleted(req.user);
    await prisma.user.delete({ where: { id: req.userId } });
  }
}
```

### provisionCustomDomainSsl
Queue: `scheduled` | Cron: every 30 min | Priority: 4 | Attempts: 2 | Timeout: 120s

```typescript
// Finds projects with customDomainVerified=true and customDomainSslStatus IN (null, 'failed')
// Calls domain service to provision Let's Encrypt cert via certbot or ACME client
// Updates customDomainSslStatus and generates nginx config
export async function provisionSslJob() {
  const pending = await prisma.project.findMany({
    where: { customDomainVerified: true, customDomainSslStatus: { in: [null, 'failed'] } },
  });
  for (const project of pending) {
    if (!project.customDomain) continue;
    await domainService.provisionSsl(project.customDomain, project.id);
  }
}
```

### pruneAuditLogs / pruneCronLogs / pruneDataExports
Queue: `maintenance` | Cron: weekly | Priority: 8 | Attempts: 1 | Timeout: 60s

```typescript
// Deletes records older than retention period (configurable in system_settings)
// audit_logs: default 90 days
// cron_logs: default 30 days
// data_export_requests: delete expired download URLs after 7 days
export async function pruneDataJob() {
  const auditDays = await SystemSetting.getInt('audit_log_retention_days', 90);
  await prisma.auditLog.deleteMany({ where: { createdAt: { lt: daysAgo(auditDays) } } });
  await prisma.cronLog.deleteMany({ where: { createdAt: { lt: daysAgo(30) } } });
  await prisma.dataExportRequest.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}
```

### purgeOldTrashedProjects
Queue: `maintenance` | Cron: daily 5am | Priority: 6 | Attempts: 2 | Timeout: 120s

```typescript
// Permanently deletes projects soft-deleted more than 30 days ago
// Also deletes their R2 files and AI service workspaces
export async function purgeOldProjectsJob() {
  const cutoff = daysAgo(30);
  const trashed = await prisma.project.findMany({
    where: { deletedAt: { lte: cutoff } },
  });
  for (const project of trashed) {
    await storageService.deleteProjectFiles(project.id);
    await prisma.project.delete({ where: { id: project.id } });
  }
}
```

### sendRenewalReminders
Queue: `scheduled` | Cron: daily 9am | Priority: 5 | Attempts: 2 | Timeout: 60s

```typescript
// Finds subscriptions renewing in exactly 7 days
// Sends renewal reminder email
export async function sendRenewalRemindersJob() {
  const target = new Date();
  target.setDate(target.getDate() + 7);
  const start = new Date(target); start.setHours(0, 0, 0, 0);
  const end = new Date(target); end.setHours(23, 59, 59, 999);
  const subs = await prisma.subscription.findMany({
    where: { status: 'active', renewalAt: { gte: start, lte: end } },
    include: { user: true, plan: true },
  });
  for (const sub of subs) {
    await emailService.sendRenewalReminder(sub.user, sub.plan, sub.renewalAt!);
  }
}
```

### processDataExport
// NOTE: This is separate from processAccountDeletion. Data export = GDPR download request.
// Account deletion = permanent user removal. Both are separate commands in source.
### processDataExport
Queue: `maintenance` | Triggered: on POST /api/v1/profile/export-data | Priority: 3 | Attempts: 3 | Timeout: 300s

```typescript
// Collects all user data: profile, projects, conversations, billing, files
// Packages as JSON + ZIP, uploads to R2 with 7-day expiry
// Updates DataExportRequest with downloadUrl, sends email
export async function processDataExportJob(userId: number, requestId: number) {
  const data = await dataExportService.collectUserData(userId);
  const zipUrl = await storageService.uploadDataExport(userId, data);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.dataExportRequest.update({
    where: { id: requestId },
    data: { status: 'completed', downloadUrl: zipUrl, expiresAt },
  });
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user) await emailService.sendDataExportReady(user, zipUrl, expiresAt);
}
```

### flushSentryReports
Queue: `scheduled` | Cron: every 5 min | Priority: 7 | Attempts: 1 | Timeout: 30s

```typescript
// Sends queued SentryPendingReport records to Sentry API
// Clears sent records from DB
export async function flushSentryReportsJob() {
  if (!process.env.SENTRY_DSN) return;
  const reports = await prisma.sentryPendingReport.findMany({ take: 50 });
  for (const report of reports) {
    await sentryService.send(report.payload);
    await prisma.sentryPendingReport.delete({ where: { id: report.id } });
  }
}
```

### refreshInternalAiContent
Queue: `scheduled` | Cron: `0 5,12,17 * * *` (3x daily: 5am, 12pm, 5pm) | Priority: 6 | Attempts: 2 | Timeout: 60s

```typescript
// Regenerates AI-powered UI copy (suggestions, typing prompts, greetings, hero headlines,
// hero subtitles) for all active locales and caches them for 4 hours (CACHE_TTL=14400s).
// Evidence: Install/app/Console/Commands/RefreshInternalAiContent.php
//           Install/app/Services/InternalAiService.php
export async function refreshInternalAiContentJob() {
  const languages = await prisma.language.findMany({ where: { isActive: true } });
  for (const lang of languages) {
    await internalAiService.refreshAllContentForLocale(lang.code);
  }
}
```

## 6.3 Job Logging

Every scheduled job wraps its execution in a CronLog record:

```typescript
// apps/api/src/jobs/withCronLog.ts
export async function withCronLog(name: string, fn: () => Promise<void>) {
  const log = await prisma.cronLog.create({
    data: { name, class: name, triggeredBy: 'cron', status: 'running', startedAt: new Date() },
  });
  try {
    await fn();
    await prisma.cronLog.update({
      where: { id: log.id },
      data: { status: 'success', finishedAt: new Date() },
    });
  } catch (err: unknown) {
    await prisma.cronLog.update({
      where: { id: log.id },
      data: { status: 'failed', error: String(err), finishedAt: new Date() },
    });
    throw err;
  }
}
```
