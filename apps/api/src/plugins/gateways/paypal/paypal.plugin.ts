import axios from 'axios';
import {
  PaymentGatewayPlugin,
  CheckoutParams,
  CheckoutResult,
  WebhookEvent,
} from '../../base/paymentGateway.interface';
import { logger } from '../../../lib/logger';

interface PayPalConfig {
  client_id: string;
  client_secret: string;
  mode: 'sandbox' | 'live';
  webhook_id?: string;
}

export default class PayPalPlugin implements PaymentGatewayPlugin {
  readonly slug = 'paypal';
  private config: PayPalConfig;
  private baseUrl: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config: PayPalConfig) {
    this.config = config;
    this.baseUrl =
      config.mode === 'sandbox'
        ? 'https://api-m.sandbox.paypal.com'
        : 'https://api-m.paypal.com';
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }
    const response = await axios.post(
      `${this.baseUrl}/v1/oauth2/token`,
      'grant_type=client_credentials',
      {
        auth: { username: this.config.client_id, password: this.config.client_secret },
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }
    );
    this.accessToken = response.data.access_token;
    this.tokenExpiry = Date.now() + (response.data.expires_in - 60) * 1000;
    return this.accessToken!;
  }

  async createCheckoutSession(params: CheckoutParams): Promise<CheckoutResult> {
    const token = await this.getAccessToken();
    const appUrl = process.env.APP_URL || 'http://localhost:3000';

    const response = await axios.post(
      `${this.baseUrl}/v2/checkout/orders`,
      {
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: 'USD',
              value: params.price.toFixed(2),
            },
            description: `Plan #${params.planId}`,
            custom_id: `${params.userId}:${params.planId}`,
          },
        ],
        application_context: {
          return_url: `${appUrl}/dashboard/billing?success=true`,
          cancel_url: `${appUrl}/dashboard/billing?cancelled=true`,
        },
      },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );

    const order = response.data;
    const approveLink = order.links.find((l: any) => l.rel === 'approve');

    return {
      url: approveLink?.href ?? '',
      sessionId: order.id,
    };
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<WebhookEvent> {
    // signature param contains all PayPal headers as a JSON string
    let headers: Record<string, string>;
    try {
      headers = JSON.parse(signature);
    } catch {
      throw new Error('Invalid PayPal webhook headers');
    }

    const requiredHeaders = [
      'PAYPAL-AUTH-ALGO',
      'PAYPAL-CERT-URL',
      'PAYPAL-TRANSMISSION-ID',
      'PAYPAL-TRANSMISSION-SIG',
      'PAYPAL-TRANSMISSION-TIME',
    ];

    for (const h of requiredHeaders) {
      if (!headers[h]) {
        throw new Error(`Missing required PayPal header: ${h}`);
      }
    }

    // Verify webhook signature via PayPal API
    const token = await this.getAccessToken();
    const verifyResponse = await axios.post(
      `${this.baseUrl}/v1/notifications/verify-webhook-signature`,
      {
        auth_algo: headers['PAYPAL-AUTH-ALGO'],
        cert_url: headers['PAYPAL-CERT-URL'],
        transmission_id: headers['PAYPAL-TRANSMISSION-ID'],
        transmission_sig: headers['PAYPAL-TRANSMISSION-SIG'],
        transmission_time: headers['PAYPAL-TRANSMISSION-TIME'],
        webhook_id: this.config.webhook_id || '',
        webhook_event: JSON.parse(rawBody.toString()),
      },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );

    if (verifyResponse.data.verification_status !== 'SUCCESS') {
      throw new Error('PayPal webhook signature verification failed');
    }

    const event = JSON.parse(rawBody.toString());
    return this.mapPayPalEvent(event);
  }

  private mapPayPalEvent(event: any): WebhookEvent {
    const resource = event.resource || {};
    switch (event.event_type) {
      case 'BILLING.SUBSCRIPTION.ACTIVATED':
        return {
          type: 'subscription.activated',
          externalSubscriptionId: resource.id,
          externalTransactionId: event.id,
          metadata: { paypalEventType: event.event_type },
        };
      case 'BILLING.SUBSCRIPTION.CANCELLED':
        return {
          type: 'subscription.cancelled',
          externalSubscriptionId: resource.id,
          externalTransactionId: event.id,
          metadata: { paypalEventType: event.event_type },
        };
      case 'PAYMENT.SALE.COMPLETED':
        return {
          type: 'payment.completed',
          externalTransactionId: resource.id,
          amount: parseFloat(resource.amount?.total || '0'),
          currency: resource.amount?.currency,
          metadata: { paypalEventType: event.event_type },
        };
      default:
        return {
          type: 'payment.completed',
          metadata: { paypalEventType: event.event_type, eventId: event.id },
        };
    }
  }

  async captureOrder(orderId: string): Promise<{ transactionId: string }> {
    const token = await this.getAccessToken();
    const response = await axios.post(
      `${this.baseUrl}/v2/checkout/orders/${orderId}/capture`,
      {},
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );
    const capture = response.data.purchase_units?.[0]?.payments?.captures?.[0];
    return { transactionId: capture?.id || orderId };
  }

  async cancelSubscription(externalSubscriptionId: string): Promise<void> {
    const token = await this.getAccessToken();
    await axios.post(
      `${this.baseUrl}/v1/billing/subscriptions/${externalSubscriptionId}/cancel`,
      { reason: 'Cancelled by user' },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );
  }

  async getSubscription(
    externalSubscriptionId: string
  ): Promise<{ status: string; endsAt?: Date }> {
    const token = await this.getAccessToken();
    const response = await axios.get(
      `${this.baseUrl}/v1/billing/subscriptions/${externalSubscriptionId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const sub = response.data;
    return {
      status: sub.status?.toLowerCase() || 'unknown',
      endsAt: sub.billing_info?.next_billing_time
        ? new Date(sub.billing_info.next_billing_time)
        : undefined,
    };
  }
}
