import prisma from '../lib/prisma';
import { logger } from '../lib/logger';

/**
 * Expire subscriptions that have passed their endsAt date.
 * Cron: 0 1 * * * — daily at 01:00 UTC
 *
 * - Finds subscriptions where endsAt < now() AND status = 'active'
 * - Sets subscription.status = 'expired'
 * - Sets user.planId = freePlan.id
 * - Creates CronLog entry on completion
 */
export async function manageSubscriptionsJob(): Promise<void> {
  const startedAt = new Date();
  let processedCount = 0;

  try {
    const now = new Date();

    // Find the free plan
    const freePlan = await prisma.plan.findFirst({ where: { slug: 'free' } });

    // Find expired active subscriptions
    const expiredSubscriptions = await prisma.subscription.findMany({
      where: {
        status: 'active',
        endsAt: { lt: now },
      },
    });

    for (const subscription of expiredSubscriptions) {
      await prisma.$transaction([
        prisma.subscription.update({
          where: { id: subscription.id },
          data: { status: 'expired' },
        }),
        prisma.user.update({
          where: { id: subscription.userId },
          data: { planId: freePlan?.id ?? null },
        }),
      ]);

      processedCount++;
    }

    // Create CronLog entry
    await prisma.cronLog.create({
      data: {
        name: 'manageSubscriptions',
        class: 'manageSubscriptionsJob',
        triggeredBy: 'cron',
        status: 'success',
        message: `Expired ${processedCount} subscriptions`,
        startedAt,
        finishedAt: new Date(),
      },
    });

    logger.info({ processedCount }, 'manageSubscriptionsJob completed');
  } catch (err) {
    logger.error({ err }, 'manageSubscriptionsJob failed');

    await prisma.cronLog.create({
      data: {
        name: 'manageSubscriptions',
        class: 'manageSubscriptionsJob',
        triggeredBy: 'cron',
        status: 'failed',
        error: err instanceof Error ? err.message : String(err),
        startedAt,
        finishedAt: new Date(),
      },
    });

    throw err;
  }
}
