import { Router, Request, Response, IRouter } from 'express';
import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';

const router: IRouter = Router();

router.get('/', async (_req: Request, res: Response) => {
  let dbStatus: 'ok' | 'error' = 'ok';
  let redisStatus: 'ok' | 'error' = 'ok';

  // Check PostgreSQL
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = 'error';
  }

  // Check Redis
  try {
    const pong = await redis.ping();
    if (pong !== 'PONG') redisStatus = 'error';
  } catch {
    redisStatus = 'error';
  }

  const statusCode = dbStatus === 'ok' && redisStatus === 'ok' ? 200 : 503;

  res.status(statusCode).json({
    db: dbStatus,
    redis: redisStatus,
  });
});

export default router;
