import { RequestHandler } from 'express';
import { verifyJwt } from '../lib/jwt';
import prisma from '../lib/prisma';

const UNAUTHORIZED = { error: { code: 'auth/unauthorized' } };

const authMiddleware: RequestHandler = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json(UNAUTHORIZED);
    return;
  }

  const token = authHeader.slice(7);

  try {
    const payload = verifyJwt(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, status: true },
    });

    if (!user) {
      res.status(401).json(UNAUTHORIZED);
      return;
    }

    req.user = { ...user, ...(payload.impersonatedBy ? { impersonatedBy: payload.impersonatedBy } : {}) };
    next();
  } catch {
    res.status(401).json(UNAUTHORIZED);
  }
};

export default authMiddleware;
