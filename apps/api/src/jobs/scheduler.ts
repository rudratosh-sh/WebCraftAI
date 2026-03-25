import cron from 'node-cron';
import { resetBuildCreditsJob } from './resetBuildCredits.job';
import { manageSubscriptionsJob } from './manageSubscriptions.job';
import { logger } from '../lib/logger';

export function startScheduler(): void {
  // Reset build credits — 1st of month at 00:00 UTC
  cron.schedule('0 0 1 * *', async () => {
    logger.info('Running resetBuildCreditsJob');
    try {
      await resetBuildCreditsJob();
    } catch (err) {
      logger.error({ err }, 'resetBuildCreditsJob failed in scheduler');
    }
  });

  // Manage subscriptions — daily at 01:00 UTC
  cron.schedule('0 1 * * *', async () => {
    logger.info('Running manageSubscriptionsJob');
    try {
      await manageSubscriptionsJob();
    } catch (err) {
      logger.error({ err }, 'manageSubscriptionsJob failed in scheduler');
    }
  });

  logger.info('Job scheduler started');
}
