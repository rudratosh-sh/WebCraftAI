import { Request, Response, NextFunction } from 'express';
import prisma from '../lib/prisma';

/**
 * Require the user to have build credits available.
 * Admin users bypass all checks.
 * Users with their own API key bypass credit checks.
 * Returns HTTP 402 (not 403) when credits are insufficient.
 */
export const requireBuildCredits = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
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
        aiSettings: true,
      },
    });

    if (!user) {
      res.status(401).json({ error: { code: 'auth/unauthorized' } });
      return;
    }

    // Check if user has their own API key configured
    const hasOwnKey = !!(
      user.plan?.allowUserAiApiKey &&
      (
        user.aiSettings?.openaiApiKey ||
        user.aiSettings?.anthropicApiKey ||
        user.aiSettings?.grokApiKey ||
        user.aiSettings?.deepseekApiKey ||
        user.aiSettings?.zhipuApiKey
      )
    );

    // Users with own API key bypass credit checks
    if (hasOwnKey) {
      next();
      return;
    }

    // Check build credits
    if (user.buildCredits <= 0) {
      res.status(402).json({
        error: {
          code: 'credits/insufficient',
          message: 'You have no build credits remaining',
          remaining: Number(user.buildCredits),
          required: 1,
        },
      });
      return;
    }

    next();
  } catch (err) {
    res.status(500).json({ error: { code: 'middleware/internal-error' } });
  }
};
