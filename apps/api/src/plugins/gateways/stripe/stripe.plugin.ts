import Stripe from 'stripe';
import prisma from '../../../lib/prisma';
import { logger } from '../../../lib/logger';
import {
  PaymentGatewayPlugin,
  CheckoutParams,
  CheckoutResult,
  WebhookEvent,
} from '../../base/paymentGateway.interface';

interface StripeConfig {
  publishableKey: string;
  secretKey: string;
  webhookSecret: string;
}

export default class StripePlugin implements PaymentGatewayPlugin {
  readonly slug = 'stripe';

  private stripe: Stripe;
  private webhookSecret: string;

  constructor(config: StripeConfig) {
    this.stripe = new Stripe(config.secretKey, {
      apiVersion: '2026-02-25.clover',
    });
    this.webhookSecret = config.webhookSecret;
  }

  async createCheckoutSession(params: CheckoutParams): Promise<CheckoutResult> {
    const appUrl = process.env.APP_URL || 'http://localhost:3000';

    // Ensure user has a Stripe customer ID
    let stripeCustomerId: string | undefined;
    const user = await prisma.user.findUnique({ where: { id: params.userId } });

    if (!user) {
      throw new Error('User not found');
    }

    if (user.stripeCustomerId) {
      stripeCustomerId = user.stripeCustomerId;
    } else {
      // Create Stripe customer and save to User record
      const customer = await this.stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: { userId: String(params.userId) },
      });
      stripeCustomerId = customer.id;
      await prisma.user.update({
        where: { id: params.userId },
        data: { stripeCustomerId: customer.id },
      });
    }

    const session = await this.stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: 'subscription',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Plan #${params.planId}`,
              metadata: { planId: String(params.planId) },
            },
            unit_amount: Math.round(params.price * 100),
            recurring: {
              interval: params.billingPeriod === 'yearly' ? 'year' : 'month',
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${appUrl}/dashboard/billing?success=true`,
      cancel_url: `${appUrl}/dashboard/billing?cancelled=true`,
      metadata: {
        userId: String(params.userId),
        planId: String(params.planId),
        ...(params.metadata || {}),
      },
    });

    return {
      url: session.url!,
      sessionId: session.id,
    };
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<WebhookEvent> {
    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, this.webhookSecret);
    } catch (err) {
      logger.error({ err }, 'Stripe webhook signature verification failed');
      throw err;
    }

    return this.mapStripeEvent(event);
  }

  private mapStripeEvent(event: Stripe.Event): WebhookEvent {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        return {
          type: 'subscription.activated',
          externalSubscriptionId: session.subscription as string | undefined,
          externalTransactionId: session.id,
          metadata: {
            userId: session.metadata?.userId,
            planId: session.metadata?.planId,
            sessionId: session.id,
          },
        };
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        return {
          type: sub.status === 'active' ? 'subscription.activated' : 'subscription.cancelled',
          externalSubscriptionId: sub.id,
          externalTransactionId: sub.id,
          metadata: { status: sub.status },
        };
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        return {
          type: 'subscription.cancelled',
          externalSubscriptionId: sub.id,
          externalTransactionId: sub.id,
          metadata: { status: 'cancelled' },
        };
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        // In Stripe v20, subscription is accessed via parent.subscription_details
        const subscriptionId = invoice.parent?.type === 'subscription_details'
          ? (invoice.parent.subscription_details?.subscription as string | undefined)
          : undefined;
        return {
          type: 'payment.failed',
          externalSubscriptionId: subscriptionId,
          externalTransactionId: invoice.id,
          amount: invoice.amount_due / 100,
          currency: invoice.currency,
          metadata: { invoiceId: invoice.id },
        };
      }

      default:
        // Return a generic event for unhandled types — caller decides what to do
        return {
          type: 'payment.completed',
          metadata: { stripeEventType: event.type, eventId: event.id },
        };
    }
  }

  async cancelSubscription(externalSubscriptionId: string): Promise<void> {
    await this.stripe.subscriptions.cancel(externalSubscriptionId);
  }

  async getSubscription(externalSubscriptionId: string): Promise<{ status: string; endsAt?: Date }> {
    const sub = await this.stripe.subscriptions.retrieve(externalSubscriptionId);
    return {
      status: sub.status,
      endsAt: sub.ended_at
        ? new Date(sub.ended_at * 1000)
        : undefined,
    };
  }

  async createPortalSession(stripeCustomerId: string): Promise<{ url: string }> {
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const session = await this.stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: `${appUrl}/dashboard/billing`,
    });
    return { url: session.url };
  }
}
