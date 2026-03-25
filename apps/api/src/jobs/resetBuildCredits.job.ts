import prisma from '../lib/prisma';
import { logger } from '../lib/logger';

/**
 * Reset build credits for all active subscribers.
 * Cron: 0 0 1 * * — 1st of month at 00:00 UTC
 *
 * - Sets user.buildCredits = plan.monthlyBuildCredits for all active subscribers
 * - Sets user.creditsResetAt = now()
 * - Does NOT delete BuildCreditUsage records
 * - Creates CronLog entry on completion
 */
export async function resetBuildCreditsJob(): Promise<void> {
  const startedAt = new Date();
  let processedCount = 0;

  try {
    // Find all active subscriptions with their plan
    const activeSubscriptions = await prisma.subscription.findMany({
      where: { status: 'active' },
      include: { plan: true },
    });

    for (const subscription of activeSubscriptions) {
      if (!subscription.plan) continue;

      await prisma.user.update({
        where: { id: subscription.userId },
        data: {
          buildCredits: subscription.plan.monthlyBuildCredits,
          creditsResetAt: new Date(),
        },
      });

      processedCount++;
    }

    // Create CronLog entry
    await prisma.cronLog.create({
      data: {
        name: 'resetBuildCredits',
        class: 'resetBuildCreditsJob',
        triggeredBy: 'cron',
        status: 'success',
        message: `Reset build credits for ${processedCount} users`,
        startedAt,
        finishedAt: new Date(),
      },
    });

    logger.info({ processedCount }, 'resetBuildCreditsJob completed');
  } catch (err) {
    logger.error({ err }, 'resetBuildCreditsJob failed');

    await prisma.cronLog.create({
      data: {
        name: 'resetBuildCredits',
        class: 'resetBuildCreditsJob',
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
