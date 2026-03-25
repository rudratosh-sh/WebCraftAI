import { RequestHandler } from 'express';
import prisma from '../../lib/prisma';
import { logger } from '../../lib/logger';

// GET /api/v1/admin/subscriptions
export const listSubscriptions: RequestHandler = async (req, res) => {
  const { page = '1', perPage = '20', status, search, gateway } = req.query as Record<string, string>;
  const skip = (parseInt(page) - 1) * parseInt(perPage);

  const where: any = {};
  if (status) where.status = status;
  if (gateway) where.gateway = gateway;
  if (search) {
    where.user = {
      OR: [
        { email: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  try {
    const [subscriptions, total] = await Promise.all([
      prisma.subscription.findMany({
        where,
        skip,
        take: parseInt(perPage),
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, avatar: true } },
          plan: { select: { id: true, name: true, slug: true, price: true, billingPeriod: true } },
        },
      }),
      prisma.subscription.count({ where }),
    ]);

    res.json({
      data: subscriptions.map(s => ({
        ...s,
        amount: s.amount.toString(),
        plan: s.plan ? { ...s.plan, price: s.plan.price.toString() } : null,
      })),
      total,
      page: parseInt(page),
      perPage: parseInt(perPage),
    });
  } catch (err) {
    logger.error({ err }, 'listSubscriptions failed');
    res.status(500).json({ error: { code: 'admin/internal-error' } });
  }
};

// GET /api/v1/admin/subscriptions/:id
export const getSubscription: RequestHandler = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        plan: true,
        transactions: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!subscription) {
      res.status(404).json({ error: { code: 'subscription/not-found' } });
      return;
    }
    res.json({ data: subscription });
  } catch (err) {
    logger.error({ err }, 'getSubscription failed');
    res.status(500).json({ error: { code: 'admin/internal-error' } });
  }
};

// PUT /api/v1/admin/subscriptions/:id
export const updateSubscription: RequestHandler = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { endsAt, adminNotes } = req.body;
  try {
    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        ...(endsAt ? { endsAt: new Date(endsAt) } : {}),
        ...(adminNotes !== undefined ? { adminNotes } : {}),
      },
    });
    res.json({ data: updated });
  } catch (err) {
    logger.error({ err }, 'updateSubscription failed');
    res.status(500).json({ error: { code: 'admin/internal-error' } });
  }
};

// GET /api/v1/admin/subscriptions/export
export const exportSubscriptions: RequestHandler = async (req, res) => {
  const { status, search, gateway } = req.query as Record<string, string>;

  const where: any = {};
  if (status) where.status = status;
  if (gateway) where.gateway = gateway;
  if (search) {
    where.user = {
      OR: [
        { email: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  try {
    const subscriptions = await prisma.subscription.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        plan: { select: { name: true, billingPeriod: true } },
      },
    });

    const header = 'ID,User Name,Email,Plan,Billing Period,Status,Gateway,Amount,Starts At,Ends At,Created At\n';
    const rows = subscriptions.map(s => [
      s.id,
      `"${(s.user.name ?? '').replace(/"/g, '""')}"`,
      `"${s.user.email}"`,
      `"${(s.plan?.name ?? '').replace(/"/g, '""')}"`,
      s.plan?.billingPeriod ?? '',
      s.status,
      s.gateway ?? '',
      s.amount.toString(),
      s.startsAt ? s.startsAt.toISOString() : '',
      s.endsAt ? s.endsAt.toISOString() : '',
      s.createdAt.toISOString(),
    ].join(','));

    const date = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="subscriptions-${date}.csv"`);
    res.send(header + rows.join('\n'));
  } catch (err) {
    logger.error({ err }, 'exportSubscriptions failed');
    res.status(500).json({ error: { code: 'admin/internal-error' } });
  }
};

// DELETE /api/v1/admin/subscriptions/:id
export const cancelSubscription: RequestHandler = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    await prisma.subscription.update({
      where: { id },
      data: { status: 'cancelled', cancelledAt: new Date() },
    });
    res.json({ success: true });
  } catch (err) {
    logger.error({ err }, 'cancelSubscription failed');
    res.status(500).json({ error: { code: 'admin/internal-error' } });
  }
};
