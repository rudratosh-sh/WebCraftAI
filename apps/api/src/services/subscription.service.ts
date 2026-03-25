import { randomUUID } from 'crypto';
import prisma from '../lib/prisma';
import { logger } from '../lib/logger';

/**
 * Activate a subscription after successful payment.
 * Called by webhook handlers when payment is confirmed.
 *
 * @param externalSubscriptionId - The gateway's subscription ID (e.g. Stripe sub_xxx)
 * @param externalTransactionId  - The gateway's transaction/session ID for idempotency
 */
export async function activateSubscription(
  externalSubscriptionId: string,
  externalTransactionId: string
): Promise<void> {
  // Find the pending subscription
  const subscription = await prisma.subscription.findFirst({
    where: {
      externalSubscriptionId,
      status: { in: ['pending', 'active'] },
    },
    include: { plan: true },
  });

  if (!subscription) {
    logger.warn({ externalSubscriptionId }, 'activateSubscription: subscription not found');
    return;
  }

  if (subscription.status === 'active') {
    logger.info({ externalSubscriptionId }, 'activateSubscription: already active, skipping');
    return;
  }

  const now = new Date();
  const endsAt = calculateEndsAt(subscription.plan.billingPeriod, now);

  await prisma.$transaction([
    prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'active',
        startsAt: now,
        endsAt,
      },
    }),
    prisma.user.update({
      where: { id: subscription.userId },
      data: {
        planId: subscription.planId,
        buildCredits: subscription.plan.monthlyBuildCredits,
      },
    }),
    prisma.transaction.create({
      data: {
        transactionId: randomUUID(),
        externalTransactionId,
        userId: subscription.userId,
        subscriptionId: subscription.id,
        amount: subscription.amount,
        currency: 'USD',
        status: 'completed',
        type: 'subscription_new',
        paymentMethod: subscription.paymentMethod ?? 'stripe',
        transactionDate: now,
      },
    }),
  ]);

  logger.info({ externalSubscriptionId, userId: subscription.userId }, 'Subscription activated');
}

/**
 * Cancel a subscription (set status to cancelled).
 */
export async function cancelSubscriptionByExternalId(
  externalSubscriptionId: string
): Promise<void> {
  const subscription = await prisma.subscription.findFirst({
    where: { externalSubscriptionId },
  });

  if (!subscription) {
    logger.warn({ externalSubscriptionId }, 'cancelSubscription: subscription not found');
    return;
  }

  await prisma.subscription.update({
    where: { id: subscription.id },
    data: {
      status: 'cancelled',
      cancelledAt: new Date(),
    },
  });

  logger.info({ externalSubscriptionId }, 'Subscription cancelled');
}

/**
 * Expire a subscription and downgrade user to free plan.
 */
export async function expireSubscription(subscriptionId: number): Promise<void> {
  const freePlan = await prisma.plan.findFirst({ where: { slug: 'free' } });

  await prisma.$transaction([
    prisma.subscription.update({
      where: { id: subscriptionId },
      data: { status: 'expired' },
    }),
    prisma.user.updateMany({
      where: {
        subscriptions: { some: { id: subscriptionId } },
      },
      data: { planId: freePlan?.id ?? null },
    }),
  ]);
}

function calculateEndsAt(billingPeriod: string, from: Date): Date {
  const endsAt = new Date(from);
  if (billingPeriod === 'yearly') {
    endsAt.setFullYear(endsAt.getFullYear() + 1);
  } else if (billingPeriod === 'lifetime') {
    endsAt.setFullYear(endsAt.getFullYear() + 100);
  } else {
    // monthly (default)
    endsAt.setMonth(endsAt.getMonth() + 1);
  }
  return endsAt;
}
