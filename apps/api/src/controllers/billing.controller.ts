import { RequestHandler } from 'express';
import prisma from '../lib/prisma';
import { pluginManager } from '../plugins/PluginManager';
import * as billingService from '../services/billing.service';
import { activateSubscription } from '../services/subscription.service';
import { logger } from '../lib/logger';
import StripePlugin from '../plugins/gateways/stripe/stripe.plugin';
import PayPalPlugin from '../plugins/gateways/paypal/paypal.plugin';
import BankTransferPlugin from '../plugins/gateways/bank-transfer/bankTransfer.plugin';
import { generateInvoicePdf } from '../services/invoice.service';

// GET /api/v1/plans — public
export const getPublicPlans: RequestHandler = async (_req, res) => {
  try {
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    const serialized = plans.map(plan => ({
      ...plan,
      price: plan.price.toString(),
      monthlyBuildCredits: plan.monthlyBuildCredits.toString(),
      maxStorageMb: plan.maxStorageMb?.toString() ?? null,
    }));

    res.json({ data: serialized });
  } catch (err) {
    logger.error({ err }, 'getPublicPlans failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// GET /api/v1/billing/subscription
export const getMySubscription: RequestHandler = async (req, res) => {
  try {
    const subscription = await billingService.getMySubscription(req.user!.id);
    res.json({ data: subscription });
  } catch (err) {
    logger.error({ err }, 'getMySubscription failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// POST /api/v1/billing/subscribe
export const createCheckout: RequestHandler = async (req, res) => {
  const { planId, gateway } = req.body;

  if (!planId || !gateway) {
    res.status(400).json({ error: { code: 'validation/missing-fields', message: 'planId and gateway are required' } });
    return;
  }

  try {
    const result = await billingService.createCheckout(req.user!.id, parseInt(planId, 10), gateway);
    res.json({ data: result });
  } catch (err: any) {
    if (err.status) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    logger.error({ err }, 'createCheckout failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// POST /api/v1/billing/cancel
export const cancelSubscription: RequestHandler = async (req, res) => {
  try {
    await billingService.cancelSubscription(req.user!.id);
    res.json({ success: true });
  } catch (err: any) {
    if (err.status) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    logger.error({ err }, 'cancelSubscription failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// POST /api/v1/billing/portal
export const createPortalSession: RequestHandler = async (req, res) => {
  try {
    // Load the user's stripeCustomerId
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { stripeCustomerId: true },
    });

    if (!user?.stripeCustomerId) {
      res.status(400).json({ error: { code: 'billing/no-stripe-customer', message: 'No Stripe customer ID found for this user' } });
      return;
    }

    // Get the Stripe plugin — must be active
    let stripePlugin: StripePlugin;
    try {
      stripePlugin = pluginManager.getGateway('stripe') as StripePlugin;
    } catch {
      res.status(400).json({ error: { code: 'billing/stripe-inactive', message: 'Stripe plugin is not active' } });
      return;
    }

    const { url } = await stripePlugin.createPortalSession(user.stripeCustomerId);
    res.json({ data: { portalUrl: url } });
  } catch (err) {
    logger.error({ err }, 'createPortalSession failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// GET /api/v1/billing/invoice/:transactionId
export const downloadInvoice: RequestHandler = async (req, res) => {
  const transactionId = parseInt(req.params.transactionId, 10);

  if (isNaN(transactionId)) {
    res.status(404).json({ error: { code: 'transaction/not-found', message: 'Transaction not found' } });
    return;
  }

  try {
    const pdfBuffer = await generateInvoicePdf(transactionId, req.user!.id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${transactionId}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (err: any) {
    if (err.status === 404) {
      res.status(404).json({ error: { code: err.code, message: err.message } });
      return;
    }
    if (err.status === 403) {
      res.status(403).json({ error: { code: err.code, message: err.message } });
      return;
    }
    logger.error({ err }, 'downloadInvoice failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// GET /api/v1/projects/:id/build-credits
export const getBuildCredits: RequestHandler = async (req, res) => {
  const projectId = req.params.id;

  try {
    const project = await prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      include: {
        user: {
          include: {
            plan: true,
            aiSettings: true,
          },
        },
      },
    });

    if (!project) {
      res.status(404).json({ error: { code: 'project/not-found', message: 'Project not found' } });
      return;
    }

    const user = project.user;
    const plan = user.plan;

    // Determine if user is using their own API key
    const usingOwnKey = !!(plan?.allowUserAiApiKey && (
      user.aiSettings?.openaiApiKey ||
      user.aiSettings?.anthropicApiKey ||
      user.aiSettings?.grokApiKey ||
      user.aiSettings?.deepseekApiKey ||
      user.aiSettings?.zhipuApiKey
    ));

    // Get selected model cost (placeholder — actual cost depends on model pricing)
    const selectedModelCost = 1; // 1 credit per build by default

    res.json({
      data: {
        remaining: Number(user.buildCredits),
        total: plan ? Number(plan.monthlyBuildCredits) : 0,
        usingOwnKey,
        selectedModelCost,
      },
    });
  } catch (err) {
    logger.error({ err }, 'getBuildCredits failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// POST /api/v1/billing/paypal/create-order
export const createPayPalOrder: RequestHandler = async (req, res) => {
  const { planId } = req.body;

  if (!planId) {
    res.status(400).json({ error: { code: 'validation/missing-fields', message: 'planId is required' } });
    return;
  }

  try {
    const parsedPlanId = parseInt(planId, 10);
    const plan = await prisma.plan.findUnique({ where: { id: parsedPlanId } });

    if (!plan || !plan.isActive) {
      res.status(404).json({ error: { code: 'plan/not-found', message: 'Plan not found or not active' } });
      return;
    }

    let plugin: PayPalPlugin;
    try {
      plugin = pluginManager.getGateway('paypal') as PayPalPlugin;
    } catch {
      res.status(400).json({ error: { code: 'plugin/not-active', message: 'PayPal plugin is not active' } });
      return;
    }

    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const result = await plugin.createCheckoutSession({
      userId: req.user!.id,
      planId: parsedPlanId,
      price: Number(plan.price),
      billingPeriod: plan.billingPeriod,
      successUrl: `${appUrl}/dashboard/billing?success=true`,
      cancelUrl: `${appUrl}/dashboard/billing?cancelled=true`,
    });

    await prisma.subscription.create({
      data: {
        userId: req.user!.id,
        planId: parsedPlanId,
        status: 'pending',
        amount: plan.price,
        paymentMethod: 'paypal',
        gateway: 'paypal',
        externalSubscriptionId: result.sessionId,
      },
    });

    res.json({ data: { orderId: result.sessionId, approveUrl: result.url } });
  } catch (err) {
    logger.error({ err }, 'createPayPalOrder failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// POST /api/v1/billing/bank-transfer/initiate
export const initiateBankTransfer: RequestHandler = async (req, res) => {
  const { planId } = req.body;

  if (!planId) {
    res.status(400).json({ error: { code: 'validation/missing-fields', message: 'planId is required' } });
    return;
  }

  try {
    const parsedPlanId = parseInt(planId, 10);
    const plan = await prisma.plan.findUnique({ where: { id: parsedPlanId } });

    if (!plan || !plan.isActive) {
      res.status(404).json({ error: { code: 'plan/not-found', message: 'Plan not found or not active' } });
      return;
    }

    let plugin: BankTransferPlugin;
    try {
      plugin = pluginManager.getGateway('bank_transfer') as BankTransferPlugin;
    } catch {
      res.status(400).json({ error: { code: 'plugin/not-active', message: 'Bank transfer plugin is not active' } });
      return;
    }

    const result = await plugin.createCheckoutSession({
      userId: req.user!.id,
      planId: parsedPlanId,
      price: Number(plan.price),
      billingPeriod: plan.billingPeriod,
      successUrl: '',
      cancelUrl: '',
    });

    const bankDetails = plugin.getBankDetails();

    // Create pending transaction
    const { randomUUID } = await import('crypto');
    const transaction = await prisma.transaction.create({
      data: {
        transactionId: randomUUID(),
        externalTransactionId: result.sessionId, // the reference code
        userId: req.user!.id,
        amount: plan.price,
        currency: 'USD',
        status: 'pending',
        type: 'subscription_new',
        paymentMethod: 'bank_transfer',
        transactionDate: new Date(),
        metadata: {
          reference: result.sessionId,
          planId: parsedPlanId,
          planName: plan.name,
        },
      },
    });

    // Create pending subscription
    await prisma.subscription.create({
      data: {
        userId: req.user!.id,
        planId: parsedPlanId,
        status: 'pending',
        amount: plan.price,
        paymentMethod: 'bank_transfer',
        gateway: 'bank_transfer',
        externalSubscriptionId: result.sessionId,
      },
    });

    // Build instructions with substitutions
    const instructions = bankDetails.instructions
      .replace('{amount}', `${plan.price} USD`)
      .replace('{reference}', result.sessionId)
      .replace('{planName}', plan.name);

    res.json({
      data: {
        transactionId: transaction.id,
        bankName: bankDetails.bankName,
        accountNumber: bankDetails.accountNumber,
        reference: result.sessionId,
        instructions,
      },
    });
  } catch (err) {
    logger.error({ err }, 'initiateBankTransfer failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// POST /api/v1/billing/paypal/capture-order
export const capturePayPalOrder: RequestHandler = async (req, res) => {
  const { orderId } = req.body;

  if (!orderId) {
    res.status(400).json({ error: { code: 'validation/missing-fields', message: 'orderId is required' } });
    return;
  }

  try {
    let plugin: PayPalPlugin;
    try {
      plugin = pluginManager.getGateway('paypal') as PayPalPlugin;
    } catch {
      res.status(400).json({ error: { code: 'plugin/not-active', message: 'PayPal plugin is not active' } });
      return;
    }

    const captureResult = await plugin.captureOrder(orderId);

    await activateSubscription(orderId, captureResult.transactionId);

    const subscription = await prisma.subscription.findFirst({
      where: { externalSubscriptionId: orderId },
    });

    res.json({ success: true, subscriptionId: subscription?.id ?? null });
  } catch (err) {
    logger.error({ err }, 'capturePayPalOrder failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};
