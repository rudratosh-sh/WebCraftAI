import { RequestHandler } from 'express';
import prisma from '../../lib/prisma';
import { logger } from '../../lib/logger';
import { activateSubscription } from '../../services/subscription.service';

// GET /api/v1/admin/transactions
export const listTransactions: RequestHandler = async (req, res) => {
  const {
    page = '1',
    perPage = '20',
    status,       // single value OR comma-separated: "completed,pending"
    paymentMethod,
    type,
    search,
    dateFrom,
    dateTo,
    amountMin,    // new: minimum amount filter
    amountMax,    // new: maximum amount filter
    planSlug,     // new: filter by user's subscription plan slug
  } = req.query as Record<string, string>;

  const skip = (parseInt(page) - 1) * parseInt(perPage);
  const where: any = {};

  // Status: support multi-value comma-separated e.g. "completed,pending"
  if (status) {
    const statuses = status.split(',').map(s => s.trim()).filter(Boolean);
    where.status = statuses.length === 1 ? statuses[0] : { in: statuses };
  }

  if (paymentMethod) where.paymentMethod = paymentMethod;
  if (type) where.type = type;

  if (dateFrom || dateTo) {
    where.transactionDate = {};
    if (dateFrom) where.transactionDate.gte = new Date(dateFrom);
    if (dateTo) where.transactionDate.lte = new Date(dateTo);
  }

  // Amount range filter
  if (amountMin || amountMax) {
    where.amount = {};
    if (amountMin) where.amount.gte = parseFloat(amountMin);
    if (amountMax) where.amount.lte = parseFloat(amountMax);
  }

  // Plan slug filter — join through subscription → plan
  if (planSlug) {
    where.subscription = {
      plan: { slug: planSlug },
    };
  }

  if (search) {
    where.user = {
      OR: [
        { email: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  try {
    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip,
        take: parseInt(perPage),
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          subscription: { select: { id: true, planId: true, plan: { select: { name: true } } } },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    res.json({
      data: transactions.map(t => ({
        ...t,
        amount: t.amount.toString(),
      })),
      total,
      page: parseInt(page),
      perPage: parseInt(perPage),
    });
  } catch (err) {
    logger.error({ err }, 'listTransactions failed');
    res.status(500).json({ error: { code: 'admin/internal-error' } });
  }
};

// GET /api/v1/admin/transactions/:id
export const getTransaction: RequestHandler = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        subscription: { include: { plan: true } },
      },
    });
    if (!transaction) {
      res.status(404).json({ error: { code: 'transaction/not-found' } });
      return;
    }
    res.json({ data: { ...transaction, amount: transaction.amount.toString() } });
  } catch (err) {
    logger.error({ err }, 'getTransaction failed');
    res.status(500).json({ error: { code: 'admin/internal-error' } });
  }
};

// POST /api/v1/admin/transactions/:id/approve
export const approveTransaction: RequestHandler = async (req, res) => {
  const transactionId = parseInt(req.params.id, 10);

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { subscription: true },
    });

    if (!transaction) {
      res.status(404).json({ error: { code: 'transaction/not-found', message: 'Transaction not found' } });
      return;
    }

    if (transaction.status !== 'pending') {
      res.status(400).json({ error: { code: 'billing/already-processed', message: 'Transaction has already been processed' } });
      return;
    }

    // Activate the subscription
    if (transaction.subscription?.externalSubscriptionId) {
      await activateSubscription(
        transaction.subscription.externalSubscriptionId,
        transaction.externalTransactionId || transaction.transactionId
      );
    }

    // Update transaction status to completed
    await prisma.transaction.update({
      where: { id: transactionId },
      data: { status: 'completed', processedById: req.user!.id },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        event: 'approve',
        auditableType: 'transaction',
        auditableId: String(transactionId),
        newValues: { status: 'completed', approvedBy: req.user!.id },
      },
    });

    res.json({ success: true });
  } catch (err) {
    logger.error({ err }, 'approveTransaction failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};

// POST /api/v1/admin/transactions/:id/reject
export const rejectTransaction: RequestHandler = async (req, res) => {
  const transactionId = parseInt(req.params.id, 10);
  const { reason } = req.body;

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { subscription: true },
    });

    if (!transaction) {
      res.status(404).json({ error: { code: 'transaction/not-found', message: 'Transaction not found' } });
      return;
    }

    if (transaction.status !== 'pending') {
      res.status(400).json({ error: { code: 'billing/already-processed', message: 'Transaction has already been processed' } });
      return;
    }

    // Update transaction to failed
    await prisma.transaction.update({
      where: { id: transactionId },
      data: {
        status: 'failed',
        processedById: req.user!.id,
        notes: reason || 'Rejected by admin',
      },
    });

    // Cancel the linked subscription
    if (transaction.subscriptionId) {
      await prisma.subscription.update({
        where: { id: transaction.subscriptionId },
        data: { status: 'cancelled', cancelledAt: new Date() },
      });
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        event: 'reject',
        auditableType: 'transaction',
        auditableId: String(transactionId),
        newValues: { status: 'failed', rejectedBy: req.user!.id, reason },
      },
    });

    res.json({ success: true });
  } catch (err) {
    logger.error({ err }, 'rejectTransaction failed');
    res.status(500).json({ error: { code: 'billing/internal-error' } });
  }
};
