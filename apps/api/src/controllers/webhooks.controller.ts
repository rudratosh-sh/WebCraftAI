import { Request, Response } from 'express';
import { pluginManager } from '../plugins/PluginManager';
import { logger } from '../lib/logger';
import prisma from '../lib/prisma';
import {
  activateSubscription,
  cancelSubscriptionByExternalId,
} from '../services/subscription.service';

/**
 * Stripe Webhook Handler
 *
 * - Returns 400 ONLY for invalid signature
 * - Returns 200 for all unhandled/unknown events (avoids Stripe retry storms)
 * - Idempotency: checks externalTransactionId uniqueness before processing
 */
export const stripeWebhookHandler = async (req: Request, res: Response): Promise<void> => {
  const signature = req.headers['stripe-signature'] as string;

  if (!signature) {
    res.status(400).json({ error: 'Missing Stripe-Signature header' });
    return;
  }

  let webhookEvent;

  try {
    const stripePlugin = pluginManager.getGateway('stripe') as any;
    webhookEvent = await stripePlugin.handleWebhook(req.body as Buffer, signature);
  } catch (err) {
    // Invalid signature — return 400
    logger.error({ err }, 'Stripe webhook signature verification failed');
    res.status(400).json({ error: 'Invalid signature' });
    return;
  }

  // Process the mapped webhook event
  try {
    await processStripeEvent(webhookEvent);
  } catch (err) {
    // Log but still return 200 — don't let processing errors cause Stripe retries
    logger.error({ err, webhookEvent }, 'Error processing Stripe webhook event');
  }

  res.status(200).json({ received: true });
};

async function processStripeEvent(webhookEvent: {
  type: string;
  externalSubscriptionId?: string;
  externalTransactionId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const { type, externalSubscriptionId, externalTransactionId, metadata } = webhookEvent;

  // Idempotency check — skip if we've already processed this transaction
  if (externalTransactionId) {
    const existing = await prisma.transaction.findFirst({
      where: { externalTransactionId },
    });
    if (existing) {
      logger.info({ externalTransactionId }, 'Duplicate event — already processed, skipping');
      return;
    }
  }

  switch (type) {
    case 'subscription.activated': {
      // checkout.session.completed or subscription.updated (active)
      if (externalSubscriptionId && externalTransactionId) {
        // For checkout.session.completed, we need to find/create the subscription
        // by the session metadata if externalSubscriptionId is the sub ID
        await activateSubscription(externalSubscriptionId, externalTransactionId);
      } else if (metadata?.sessionId && externalSubscriptionId) {
        // checkout.session.completed case — externalTransactionId is the session ID
        await activateSubscription(externalSubscriptionId, metadata.sessionId as string);
      }
      break;
    }

    case 'subscription.cancelled': {
      // customer.subscription.deleted
      if (externalSubscriptionId) {
        await cancelSubscriptionByExternalId(externalSubscriptionId);
      }
      break;
    }

    case 'payment.failed': {
      // invoice.payment_failed — update subscription status if needed
      if (externalSubscriptionId) {
        await prisma.subscription.updateMany({
          where: {
            externalSubscriptionId,
            status: 'active',
          },
          data: { status: 'pending' },
        });
      }
      break;
    }

    default:
      // Unknown/unhandled event — log and return 200 (no retry)
      logger.info({ type }, 'Unhandled Stripe event type — acknowledged');
      break;
  }
}

/**
 * PayPal Webhook Handler
 *
 * - Validates all 5 required PayPal headers, returns 400 if any are missing
 * - Passes headers as JSON string to plugin's handleWebhook (signature param)
 * - Returns 200 for all processed/unhandled events
 * - Idempotency: checks externalTransactionId uniqueness before processing
 */
export const paypalWebhookHandler = async (req: Request, res: Response): Promise<void> => {
  const requiredHeaders = [
    'PAYPAL-AUTH-ALGO',
    'PAYPAL-CERT-URL',
    'PAYPAL-TRANSMISSION-ID',
    'PAYPAL-TRANSMISSION-SIG',
    'PAYPAL-TRANSMISSION-TIME',
  ];

  const paypalHeaders: Record<string, string> = {};
  for (const h of requiredHeaders) {
    const val = req.headers[h.toLowerCase()] as string;
    if (!val) {
      res.status(400).json({ error: `Missing required header: ${h}` });
      return;
    }
    paypalHeaders[h] = val;
  }

  let webhookEvent;
  try {
    const paypalPlugin = pluginManager.getGateway('paypal') as any;
    webhookEvent = await paypalPlugin.handleWebhook(
      Buffer.from(JSON.stringify(req.body)),
      JSON.stringify(paypalHeaders)
    );
  } catch (err) {
    logger.error({ err }, 'PayPal webhook verification failed');
    res.status(400).json({ error: 'Invalid PayPal webhook' });
    return;
  }

  try {
    await processPayPalEvent(webhookEvent);
  } catch (err) {
    logger.error({ err, webhookEvent }, 'Error processing PayPal webhook event');
  }

  res.status(200).json({ received: true });
};

async function processPayPalEvent(webhookEvent: {
  type: string;
  externalSubscriptionId?: string;
  externalTransactionId?: string;
}): Promise<void> {
  const { type, externalSubscriptionId, externalTransactionId } = webhookEvent;

  // Idempotency check — skip if we've already processed this transaction
  if (externalTransactionId) {
    const existing = await prisma.transaction.findFirst({
      where: { externalTransactionId },
    });
    if (existing) {
      logger.info({ externalTransactionId }, 'PayPal duplicate event — skipping');
      return;
    }
  }

  switch (type) {
    case 'subscription.activated':
      if (externalSubscriptionId && externalTransactionId) {
        await activateSubscription(externalSubscriptionId, externalTransactionId);
      }
      break;
    case 'subscription.cancelled':
      if (externalSubscriptionId) {
        await cancelSubscriptionByExternalId(externalSubscriptionId);
      }
      break;
    default:
      logger.info({ type }, 'Unhandled PayPal event type — acknowledged');
      break;
  }
}
