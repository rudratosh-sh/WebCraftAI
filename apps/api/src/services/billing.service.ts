import { randomUUID } from 'crypto';
import prisma from '../lib/prisma';
import { pluginManager } from '../plugins/PluginManager';
import { logger } from '../lib/logger';

const APP_URL = process.env.APP_URL || 'http://localhost:3000';

/**
 * Create a checkout session for a plan subscription.
 * Validates the plan is active, loads the gateway plugin, creates a pending Subscription,
 * and returns the checkout URL.
 */
export async function createCheckout(
  userId: number,
  planId: number,
  gateway: string
): Promise<{ checkoutUrl: string; subscriptionId: number }> {
  // Validate plan exists and is active
  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan) {
    throw Object.assign(new Error('Plan not found'), { code: 'billing/plan-not-found', status: 404 });
  }
  if (!plan.isActive) {
    throw Object.assign(new Error('Plan is not active'), { code: 'billing/plan-inactive', status: 400 });
  }

  // Load the gateway plugin (throws if not active)
  let plugin;
  try {
    plugin = pluginManager.getGateway(gateway);
  } catch {
    throw Object.assign(
      new Error(`Payment gateway '${gateway}' is not active`),
      { code: 'billing/gateway-inactive', status: 400 }
    );
  }

  const successUrl = `${APP_URL}/dashboard/billing?success=true`;
  const cancelUrl = `${APP_URL}/dashboard/billing?cancelled=true`;

  // Call the plugin to create a checkout session
  const result = await plugin.createCheckoutSession({
    userId,
    planId,
    price: Number(plan.price),
    billingPeriod: plan.billingPeriod,
    successUrl,
    cancelUrl,
    metadata: { planId: String(planId) },
  });

  // Map gateway slug to PaymentMethod enum
  const paymentMethodMap: Record<string, string> = {
    stripe: 'stripe',
    paypal: 'paypal',
    bank_transfer: 'bank_transfer',
  };
  const paymentMethod = (paymentMethodMap[gateway] ?? 'stripe') as any;

  // Create a pending Subscription record
  const subscription = await prisma.subscription.create({
    data: {
      userId,
      planId,
      status: 'pending',
      amount: plan.price,
      paymentMethod,
      gateway,
      externalSubscriptionId: result.sessionId,
      metadata: { sessionId: result.sessionId },
    },
  });

  logger.info({ userId, planId, gateway, subscriptionId: subscription.id }, 'Checkout session created');

  return {
    checkoutUrl: result.url,
    subscriptionId: subscription.id,
  };
}

/**
 * Cancel the user's active subscription.
 * Calls the gateway plugin's cancelSubscription and sets cancelAtPeriodEnd = true.
 */
export async function cancelSubscription(userId: number): Promise<void> {
  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: 'active' },
    orderBy: { createdAt: 'desc' },
  });

  if (!subscription) {
    throw Object.assign(new Error('No active subscription found'), { code: 'billing/no-active-subscription', status: 404 });
  }

  // Call the gateway plugin to cancel if we have an external subscription ID
  if (subscription.externalSubscriptionId && subscription.gateway) {
    try {
      const plugin = pluginManager.getGateway(subscription.gateway);
      await plugin.cancelSubscription(subscription.externalSubscriptionId);
    } catch (err) {
      // Log but don't fail — still mark as cancelled in DB
      logger.warn({ err, subscriptionId: subscription.id }, 'Plugin cancelSubscription failed, proceeding with DB update');
    }
  }

  // Set cancelAtPeriodEnd = true (stored in metadata since schema doesn't have the field)
  await prisma.subscription.update({
    where: { id: subscription.id },
    data: {
      cancelledAt: new Date(),
      metadata: {
        ...(subscription.metadata as object ?? {}),
        cancelAtPeriodEnd: true,
      },
    },
  });

  logger.info({ userId, subscriptionId: subscription.id }, 'Subscription cancelled');
}

/**
 * Get the user's active subscription with plan details, or null.
 */
export async function getMySubscription(userId: number) {
  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: { in: ['active', 'pending'] } },
    include: { plan: true },
    orderBy: { createdAt: 'desc' },
  });

  if (!subscription) return null;

  return {
    ...subscription,
    amount: subscription.amount.toString(),
    plan: {
      ...subscription.plan,
      price: subscription.plan.price.toString(),
      monthlyBuildCredits: subscription.plan.monthlyBuildCredits.toString(),
      maxStorageMb: subscription.plan.maxStorageMb?.toString() ?? null,
    },
  };
}
