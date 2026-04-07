import prisma from '../config/database';
import redis from '../config/redis';

afterAll(async () => {
  await prisma.$disconnect();
  redis.quit();
});
