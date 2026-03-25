import { Request, Response, NextFunction } from 'express';
import prisma from '../lib/prisma';
import { Plan } from '@prisma/client';

/**
 * Enforce plan resource limits.
 * Admin users bypass all checks.
 * Returns HTTP 402 (not 403) when limit is exceeded.
 */
export const enforcePlanLimit = (resource: 'projects') => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // A3 fix: admin bypass is mandatory
    if (req.user?.role === 'admin') {
      next();
      return;
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        include: {
          plan: true,
          _count: {
            select: {
              projects: { where: { deletedAt: null } },
            },
          },
        },
      });

      if (!user) {
        res.status(401).json({ error: { code: 'auth/unauthorized' } });
        return;
      }

      if (resource === 'projects') {
        const maxProjects = user.plan?.maxProjects ?? null;
        // null means unlimited
        if (maxProjects !== null && user._count.projects >= maxProjects) {
          res.status(402).json({
            error: {
              code: 'project/plan_limit_reached',
              message: `Your plan allows a maximum of ${maxProjects} projects`,
              limit: maxProjects,
            },
          });
          return;
        }
      }

      next();
    } catch (err) {
      res.status(500).json({ error: { code: 'middleware/internal-error' } });
    }
  };
};

/**
 * Require a specific plan feature to be enabled.
 * Admin users bypass all checks.
 * Returns HTTP 402 (not 403) when feature is not available.
 */
export const requirePlanFeature = (feature: keyof Plan) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // A3 fix: admin bypass is mandatory
    if (req.user?.role === 'admin') {
      next();
      return;
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        include: { plan: true },
      });

      if (!user) {
        res.status(401).json({ error: { code: 'auth/unauthorized' } });
        return;
      }

      if (!user.plan?.[feature]) {
        res.status(402).json({
          error: {
            code: 'plan/feature_not_available',
            message: `Your current plan does not include this feature`,
            feature: String(feature),
          },
        });
        return;
      }

      next();
    } catch (err) {
      res.status(500).json({ error: { code: 'middleware/internal-error' } });
    }
  };
};
