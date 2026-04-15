import Redis from 'ioredis'
import logger from '../utils/logger'
import { env } from './env'

let redis: Redis

try {
  redis = new Redis(env.redisUrl, {
    connectTimeout: 5000,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => {
      if (times >= 3) {
        logger.warn('Redis bağlantısı kurulamadı. Cache devre dışı bırakıldı.');
        return null; // stop retrying
      }
      return Math.min(times * 200, 1000);
    },
    lazyConnect: true,
  });

  redis.on('connect', () => logger.info('Redis connected'));
  redis.on('error', (err) => logger.warn(`Redis error (cache disabled): ${err.message || String(err)}`));
  
  // Try to connect – if it fails it won't crash the server
  redis.connect().catch(() => {
    logger.warn('Redis could not connect. Running without cache.');
  });
} catch (err) {
  logger.warn('Redis initialization failed. Running without cache.');
  // Create a dummy redis object that gracefully handles all calls
  redis = {
    get: async () => null,
    set: async () => 'OK',
    setex: async () => 'OK',
    del: async () => 0,
    pipeline: () => ({
      get: () => ({}),
      setex: () => ({}),
      exec: async () => [],
    }),
    quit: async () => 'OK',
    on: () => ({}),
    ping: async () => 'PONG',
  } as unknown as Redis;
}

// Wrap all redis operations with null-safe fallback
const safeRedis = new Proxy(redis, {
  get(target, prop) {
    const original = (target as any)[prop];
    if (typeof original === 'function') {
      return (...args: any[]) => {
        try {
          return original.apply(target, args);
        } catch (e) {
          logger.warn(`Redis operation failed: ${String(prop)}`);
          return Promise.resolve(null);
        }
      };
    }
    return original;
  }
});

export default safeRedis;
