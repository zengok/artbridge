import redis from '../config/redis';
import prisma from '../config/database';

export const cacheService = {
  // Beğeni sayısı okuma
  async getLikeCount(postId: string): Promise<number> {
    const cachedCount = await redis.get(`post:likes:${postId}`);
    if (cachedCount !== null) {
      return parseInt(cachedCount, 10);
    }
    
    const post = await prisma.post.findUnique({ where: { id: postId }, select: { likeCount: true } });
    const count = post?.likeCount || 0;
    
    await redis.setex(`post:likes:${postId}`, 3600, count.toString()); // 1 saat
    return count;
  },

  // Beğeni sayısı yazma
  async setLikeCount(postId: string, count: number): Promise<void> {
    await redis.setex(`post:likes:${postId}`, 3600, count.toString());
  },

  // Kullanıcı beğeni durumu okuma
  async getUserLikeStatus(userId: string, postId: string): Promise<boolean> {
    const cachedStatus = await redis.get(`user:liked:${userId}:${postId}`);
    if (cachedStatus !== null) {
      return cachedStatus === '1';
    }

    const like = await prisma.like.findUnique({
      where: {
        userId_postId: { userId, postId }
      }
    });
    
    const status = like !== null;
    await redis.setex(`user:liked:${userId}:${postId}`, 1800, status ? '1' : '0'); // 30 dakika
    return status;
  },

  async setUserLikeStatus(userId: string, postId: string, status: boolean): Promise<void> {
    await redis.setex(`user:liked:${userId}:${postId}`, 1800, status ? '1' : '0');
  },

  // Batch beğeni okuma (Feed için)
  async checkBatchLikeStatus(userId: string, postIds: string[]): Promise<Record<string, boolean>> {
    if (postIds.length === 0) return {};

    const pipeline = redis.pipeline();
    postIds.forEach(id => {
      pipeline.get(`user:liked:${userId}:${id}`);
    });

    const results = await pipeline.exec();
    const statusMap: Record<string, boolean> = {};
    const missingIds: string[] = [];

    results?.forEach((result, index) => {
      const [err, val] = result as [Error | null, string | null];
      const postId = postIds[index];
      if (!err && val !== null) {
        statusMap[postId] = val === '1';
      } else {
        missingIds.push(postId);
      }
    });

    if (missingIds.length > 0) {
      const likesFromDb = await prisma.like.findMany({
        where: {
          userId,
          postId: { in: missingIds }
        }
      });
      
      const dbLikedSet = new Set(likesFromDb.map(l => l.postId));
      const setPipeline = redis.pipeline();
      
      missingIds.forEach(id => {
        const isLiked = dbLikedSet.has(id);
        statusMap[id] = isLiked;
        setPipeline.setex(`user:liked:${userId}:${id}`, 1800, isLiked ? '1' : '0');
      });
      
      await setPipeline.exec();
    }

    return statusMap;
  },

  async invalidateLikeCache(userId: string, postId: string): Promise<void> {
    await redis.del(`user:liked:${userId}:${postId}`);
    await redis.del(`post:likes:${postId}`);
  }
};
