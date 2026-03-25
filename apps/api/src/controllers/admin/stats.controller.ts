import { RequestHandler } from 'express';
import prisma from '../../lib/prisma';
import { redis } from '../../lib/redis';
import { execSync } from 'child_process';

export const getStatsOverview: RequestHandler = async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Total users
    const totalUsers = await prisma.user.count();

    // Active subscriptions
    const activeSubscriptions = await prisma.subscription.count({
      where: { status: 'active' },
    });

    // MRR (Monthly Recurring Revenue)
    const activeSubscriptionsData = await prisma.subscription.findMany({
      where: { status: 'active' },
      select: { amount: true },
    });
    const mrr = activeSubscriptionsData.reduce(
      (sum, sub) => sum + Number(sub.amount),
      0
    );

    // Builds today
    const buildsToday = await prisma.buildCreditUsage.count({
      where: {
        createdAt: { gte: startOfToday },
      },
    });

    // Credits used today
    const creditsUsedTodayData = await prisma.buildCreditUsage.aggregate({
      where: {
        createdAt: { gte: startOfToday },
      },
      _sum: {
        totalTokens: true,
      },
    });
    const creditsUsedToday = creditsUsedTodayData._sum.totalTokens || 0;

    // New users this week
    const newUsersThisWeek = await prisma.user.count({
      where: {
        createdAt: { gte: startOfWeek },
      },
    });

    // Daily revenue (last 30 days)
    const transactions = await prisma.transaction.findMany({
      where: {
        transactionDate: { gte: thirtyDaysAgo },
        status: 'completed',
      },
      select: {
        transactionDate: true,
        amount: true,
      },
      orderBy: {
        transactionDate: 'asc',
      },
    });

    const revenueByDate = new Map<string, number>();
    transactions.forEach((tx) => {
      const dateKey = tx.transactionDate.toISOString().split('T')[0];
      const current = revenueByDate.get(dateKey) || 0;
      revenueByDate.set(dateKey, current + Number(tx.amount));
    });

    const dailyRevenue = Array.from(revenueByDate.entries()).map(
      ([date, amount]) => ({
        date,
        amount,
      })
    );

    // Daily builds (last 30 days)
    const buildUsage = await prisma.buildCreditUsage.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
      },
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    const buildsByDate = new Map<string, number>();
    buildUsage.forEach((build) => {
      const dateKey = build.createdAt.toISOString().split('T')[0];
      const current = buildsByDate.get(dateKey) || 0;
      buildsByDate.set(dateKey, current + 1);
    });

    const dailyBuilds = Array.from(buildsByDate.entries()).map(
      ([date, count]) => ({
        date,
        count,
      })
    );

    res.json({
      data: {
        totalUsers,
        activeSubscriptions,
        mrr,
        buildsToday,
        creditsUsedToday,
        newUsersThisWeek,
        dailyRevenue,
        dailyBuilds,
      },
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({
      error: {
        code: 'internal_error',
        message: 'Failed to fetch stats',
      },
    });
  }
};

// GET /api/v1/admin/stats/system-health
export const getSystemHealth: RequestHandler = async (_req, res) => {
  // DB check
  let dbStatus: 'connected' | 'error' = 'error';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'error';
  }

  // Redis check
  let redisStatus: 'connected' | 'error' = 'error';
  try {
    await redis.ping();
    redisStatus = 'connected';
  } catch {
    redisStatus = 'error';
  }

  // Node version
  const nodeVersion = process.version;

  // Build ID — git short SHA if available, else fallback to process start time hash
  let buildId = 'unknown';
  try {
    buildId = execSync('git rev-parse --short HEAD', { stdio: ['pipe', 'pipe', 'pipe'] })
      .toString()
      .trim();
  } catch {
    buildId = process.env.BUILD_ID || 'dev';
  }

  res.json({
    data: {
      db: dbStatus,
      redis: redisStatus,
      nodeVersion,
      buildId,
    },
  });
};
