/**
 * Payment Gateway Plugin Interface
 * Defines the contract for all payment gateway plugins (Stripe, PayPal, Bank Transfer)
 */

export interface CheckoutParams {
  userId: number;
  planId: number;
  price: number;
  billingPeriod: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}

export interface CheckoutResult {
  url: string;
  sessionId: string;
}

export interface WebhookEvent {
  type: 'subscription.activated' | 'subscription.cancelled' | 'payment.completed' | 'payment.failed';
  externalSubscriptionId?: string;
  externalTransactionId?: string;
  userId?: number;
  amount?: number;
  currency?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentGatewayPlugin {
  readonly slug: string;
  
  createCheckoutSession(params: CheckoutParams): Promise<CheckoutResult>;
  handleWebhook(rawBody: Buffer, signature: string): Promise<WebhookEvent>;
  cancelSubscription(externalSubscriptionId: string): Promise<void>;
  getSubscription(subscriptionId: string): Promise<{ status: string; endsAt?: Date }>;
}
