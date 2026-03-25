# DOCUMENT 7 — PLUGIN SYSTEM SPEC

## 7.1 Architecture

Plugins are TypeScript modules loaded at runtime by the PluginManager. Each plugin lives in `apps/api/src/plugins/gateways/{slug}/`. The DB `plugins` table tracks which are installed and their encrypted config.

```typescript
// apps/api/src/plugins/contracts/Plugin.interface.ts
// Source: Install/app/Plugins/PaymentGateways/PayPal/plugin.json
//         Install/app/Plugins/PaymentGateways/BankTransfer/plugin.json
// NOTE: configSchema is NOT part of the manifest file.
// Configuration schema is returned by the plugin's getConfigSchema() method at runtime.
// The admin panel calls this method to dynamically render the config form.
export interface PluginManifest {
  name: string;           // Human-readable name e.g. "PayPal"
  slug: string;           // Machine name e.g. "paypal"
  description: string;    // Short description
  version: string;        // e.g. "1.0.0"
  author: string;         // Author name
  author_url: string;     // Author website URL
  type: 'payment_gateway' | 'feature';
  icon: string;           // Icon identifier or URL
  main_class: string;     // PHP class name (reference only)
  namespace: string;      // PHP namespace (reference only)
  requirements: string[]; // Required system features
  migrations: string[];   // Migration files this plugin needs
}

export interface ConfigField {
  name: string;
  label: string;
  type: 'text' | 'password' | 'textarea' | 'toggle' | 'select';
  required?: boolean;
  sensitive?: boolean;   // encrypted in DB
  placeholder?: string;
  help?: string;
  default?: string;
  options?: string[];    // for select type
}

export interface Plugin {
  manifest: PluginManifest;
  configure(config: Record<string, string>): void;
  isConfigured(): boolean;
  validateConfig(config: Record<string, string>): { valid: boolean; errors: string[] };
}
```

```typescript
// apps/api/src/plugins/contracts/PaymentGateway.interface.ts
import type { Plugin } from './Plugin.interface';

// Source: Install/app/Contracts/PaymentGatewayPlugin.php — 8 methods
export interface PaymentGatewayPlugin extends Plugin {
  // Initialize payment for a plan subscription.
  // Returns redirect URL string, or data object for inline display.
  initPayment(params: { plan: { id: number; name: string; price: number; billingPeriod: string }; user: { id: number; email: string } }): Promise<string | Record<string, unknown>>;

  // Handle webhook from payment provider. Returns HTTP 200 acknowledgement.
  handleWebhook(payload: Buffer, headers: Record<string, string>): Promise<{ status: number }>;

  // Handle callback after user completes payment. Returns redirect URL.
  callback(query: Record<string, string>): Promise<{ redirectUrl: string }>;

  // Cancel an active subscription at the gateway.
  cancelSubscription(externalSubscriptionId: string): Promise<void>;

  // Get subscription status from payment provider.
  getSubscriptionStatus(subscriptionId: string): Promise<Record<string, unknown>>;

  // List of supported currency codes. Empty array = all currencies supported.
  getSupportedCurrencies(): string[];

  // Whether this gateway supports automatic renewal.
  supportsAutoRenewal(): boolean;

  // Whether this gateway requires manual admin approval.
  requiresManualApproval(): boolean;
}
```

## 7.2 Plugin Manager

```typescript
// apps/api/src/plugins/PluginManager.ts
import { prisma } from '../lib/prisma';
import { decrypt } from '../lib/encryption';
import type { PaymentGatewayPlugin } from './contracts/PaymentGateway.interface';

class PluginManager {
  private cache = new Map<string, PaymentGatewayPlugin>();

  async getPaymentGateway(slug: string): Promise<PaymentGatewayPlugin | null> {
    if (this.cache.has(slug)) return this.cache.get(slug)!;

    const record = await prisma.plugin.findUnique({
      where: { slug, status: 'active' },
    });
    if (!record) return null;

    // Dynamic import — plugins are local modules
    const module = await import(`./gateways/${slug}/${slug}.plugin`);
    const plugin: PaymentGatewayPlugin = new module.default();

    // Decrypt and inject config
    const config = record.config ? JSON.parse(decrypt(record.config)) : {};
    plugin.configure(config);

    this.cache.set(slug, plugin);
    return plugin;
  }

  async getActivePaymentGateways(): Promise<PaymentGatewayPlugin[]> {
    const records = await prisma.plugin.findMany({
      where: { type: 'payment_gateway', status: 'active' },
    });
    const plugins: PaymentGatewayPlugin[] = [];
    for (const r of records) {
      const p = await this.getPaymentGateway(r.slug);
      if (p?.isConfigured()) plugins.push(p);
    }
    return plugins;
  }

  // Call when plugin config changes — clears cache so next call reloads
  invalidate(slug: string) {
    this.cache.delete(slug);
  }
}

export const pluginManager = new PluginManager();
```

## 7.3 Stripe Plugin

```typescript
// apps/api/src/plugins/gateways/stripe/stripe.plugin.ts
import Stripe from 'stripe';
import type { PaymentGatewayPlugin, CheckoutSession, WebhookResult } from '../../contracts/PaymentGateway.interface';
import type { PluginManifest } from '../../contracts/Plugin.interface';

export default class StripePlugin implements PaymentGatewayPlugin {
  private stripe!: Stripe;
  private config: Record<string, string> = {};

  manifest: PluginManifest = {
    name: 'Stripe', slug: 'stripe', version: '1.0.0', type: 'payment_gateway',
    description: 'Accept payments via Stripe Checkout',
    author: 'WebSwiftAI', author_url: 'https://webswiftai.app',
    icon: 'stripe', main_class: 'StripePlugin', namespace: 'Plugins\\PaymentGateways\\Stripe',
    requirements: [], migrations: [],
  };

  getConfigSchema(): ConfigField[] {
    return [
      { name: 'publishable_key', label: 'Publishable Key', type: 'text', required: true },
      { name: 'secret_key', label: 'Secret Key', type: 'password', required: true, sensitive: true },
      { name: 'webhook_secret', label: 'Webhook Secret', type: 'password', required: true, sensitive: true },
    ];
  }

  configure(config: Record<string, string>) {
    this.config = config;
    if (config.secret_key) this.stripe = new Stripe(config.secret_key);
  }

  isConfigured() {
    return !!(this.config.secret_key && this.config.webhook_secret);
  }

  validateConfig(config: Record<string, string>) {
    const errors: string[] = [];
    if (!config.secret_key?.startsWith('sk_')) errors.push('Invalid Stripe secret key format');
    if (!config.publishable_key?.startsWith('pk_')) errors.push('Invalid Stripe publishable key format');
    return { valid: errors.length === 0, errors };
  }

  async initPayment(params: { plan: { id: number; name: string; price: number; billingPeriod: string }; user: { id: number; email: string } }): Promise<string> {
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: params.user.email,
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: params.plan.name },
          unit_amount: Math.round(params.plan.price * 100),
          recurring: { interval: params.plan.billingPeriod === 'yearly' ? 'year' : 'month' },
        },
        quantity: 1,
      }],
      success_url: `${process.env.APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.APP_URL}/billing/cancel`,
      metadata: { userId: String(params.user.id), planId: String(params.plan.id) },
    });
    return session.url!;
  }

  async handleWebhook(payload: Buffer, headers: Record<string, string>): Promise<{ status: number }> {
    const signature = headers['stripe-signature'];
    const event = this.stripe.webhooks.constructEvent(payload, signature, this.config.webhook_secret);
    switch (event.type) {
      case 'checkout.session.completed':
      case 'customer.subscription.deleted':
        // Handled by billing service via event type
        break;
    }
    return { status: 200 };
  }

  async callback(query: Record<string, string>): Promise<{ redirectUrl: string }> {
    // Stripe uses webhooks, not callbacks — redirect to billing page
    return { redirectUrl: `${process.env.APP_URL}/billing` };
  }

  async cancelSubscription(externalSubscriptionId: string): Promise<void> {
    await this.stripe.subscriptions.cancel(externalSubscriptionId);
  }

  async getSubscriptionStatus(subscriptionId: string): Promise<Record<string, unknown>> {
    const sub = await this.stripe.subscriptions.retrieve(subscriptionId);
    return { status: sub.status, currentPeriodEnd: sub.current_period_end };
  }

  getSupportedCurrencies(): string[] {
    return []; // Stripe supports all currencies
  }

  supportsAutoRenewal(): boolean {
    return true;
  }

  requiresManualApproval(): boolean {
    return false;
  }

  // Stripe-specific: customer portal (not part of base interface)
  async getPortalUrl(customerId: string, returnUrl: string): Promise<string> {
    const session = await this.stripe.billingPortal.sessions.create({
      customer: customerId, return_url: returnUrl,
    });
    return session.url;
  }
}
```

## 7.4 PayPal Plugin

```typescript
// apps/api/src/plugins/gateways/paypal/paypal.plugin.ts
// Uses @paypal/checkout-server-sdk
// createCheckoutSession → creates PayPal Order, returns approval URL
// handleWebhook → verifies PayPal webhook signature, handles PAYMENT.CAPTURE.COMPLETED
// cancelSubscription → calls PayPal Subscriptions API cancel endpoint
// getPortalUrl → returns null (PayPal has no customer portal equivalent)
```

## 7.5 Bank Transfer Plugin

```typescript
// apps/api/src/plugins/gateways/bank-transfer/bankTransfer.plugin.ts
// createCheckoutSession → creates a pending Transaction record, returns bank details page URL
// handleWebhook → not applicable (manual approval flow)
// cancelSubscription → marks subscription cancelled
// getPortalUrl → returns null
// Admin approves via PUT /api/v1/admin/transactions/:id/approve
// On approval: activates subscription, sends confirmation email
```
