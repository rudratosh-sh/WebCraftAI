import crypto from 'crypto';
import prisma from '../../../lib/prisma';
import {
  PaymentGatewayPlugin,
  CheckoutParams,
  CheckoutResult,
  WebhookEvent,
} from '../../base/paymentGateway.interface';

interface BankTransferConfig {
  bank_name: string;
  account_number: string;
  instructions: string;
}

export default class BankTransferPlugin implements PaymentGatewayPlugin {
  readonly slug = 'bank_transfer';
  private config: BankTransferConfig;

  constructor(config: BankTransferConfig) {
    this.config = config;
  }

  async createCheckoutSession(_params: CheckoutParams): Promise<CheckoutResult> {
    // Generate unique reference: WSA-{YYYYMMDD}-{6charHex uppercase}
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const hexPart = crypto.randomBytes(3).toString('hex').toUpperCase();
    const reference = `WSA-${datePart}-${hexPart}`;

    return {
      url: '/dashboard/billing/bank-transfer',
      sessionId: reference,
    };
  }

  async handleWebhook(_rawBody: Buffer, _signature: string): Promise<WebhookEvent> {
    // Bank transfers are approved manually by admin — no-op webhook
    return {
      type: 'payment.completed',
      metadata: { gateway: 'bank_transfer' },
    };
  }

  async cancelSubscription(_externalSubscriptionId: string): Promise<void> {
    // No-op — manual process for bank transfers
  }

  async getSubscription(externalSubscriptionId: string): Promise<{ status: string; endsAt?: Date }> {
    const subscription = await prisma.subscription.findFirst({
      where: { externalSubscriptionId },
    });
    return {
      status: subscription?.status ?? 'unknown',
      endsAt: subscription?.endsAt ?? undefined,
    };
  }

  // Helper to get bank details for display
  getBankDetails() {
    return {
      bankName: this.config.bank_name,
      accountNumber: this.config.account_number,
      instructions: this.config.instructions,
    };
  }
}
