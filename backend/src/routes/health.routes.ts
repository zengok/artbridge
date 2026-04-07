import { Router, Request, Response } from 'express';
import prisma from '../config/database';
import redis from '../config/redis';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const startTime = Date.now();
  const services: Record<string, string> = {};

  // Database check
  try {
    await prisma.$queryRaw`SELECT 1`;
    services.database = 'connected';
  } catch {
    services.database = 'error';
  }

  // Redis check
  try {
    const pong = await redis.ping();
    services.redis = pong === 'PONG' ? 'connected' : 'unavailable';
  } catch {
    services.redis = 'unavailable';
  }

  // Cloudinary check
  services.cloudinary = process.env.CLOUDINARY_CLOUD_NAME
    ? 'configured'
    : 'not_configured (mock mode active)';

  // Firebase check
  services.firebase = process.env.FIREBASE_PROJECT_ID
    ? 'configured'
    : 'not_configured (push disabled)';

  const allOk = services.database === 'connected';

  res.status(allOk ? 200 : 503).json({
    status: allOk ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: Math.floor(process.uptime()),
    responseTimeMs: Date.now() - startTime,
    services,
  });
});

export default router;
