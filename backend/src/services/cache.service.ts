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
  },

  // ─── Kullanıcı Profil Cache ────────────────────────────────────────────────

  async getUserProfileCache(userId: string): Promise<Record<string, any> | null> {
    const cached = await redis.get(`user:profile:${userId}`);
    if (!cached) return null;
    try { return JSON.parse(cached); } catch { return null; }
  },

  async setUserProfileCache(userId: string, profile: Record<string, any>): Promise<void> {
    await redis.setex(`user:profile:${userId}`, 600, JSON.stringify(profile)); // 10 dakika
  },

  async invalidateUserProfileCache(userId: string): Promise<void> {
    await redis.del(`user:profile:${userId}`);
    await redis.del(`user:followers:${userId}`);
    await redis.del(`user:following:${userId}`);
  },

  // ─── Okunmamış Bildirim Sayısı ────────────────────────────────────────────

  async getUnreadNotificationCount(userId: string): Promise<number | null> {
    const cached = await redis.get(`user:notif:unread:${userId}`);
    if (cached === null) return null;
    return parseInt(cached, 10);
  },

  async setUnreadNotificationCount(userId: string, count: number): Promise<void> {
    await redis.setex(`user:notif:unread:${userId}`, 120, count.toString()); // 2 dakika
  },

  async invalidateUnreadNotificationCount(userId: string): Promise<void> {
    await redis.del(`user:notif:unread:${userId}`);
  },

  // ─── Feed Cache ───────────────────────────────────────────────────────────

  async getFeedCache(userId: string, cursor?: string): Promise<any[] | null> {
    const key = `feed:${userId}:${cursor ?? 'first'}`;
    const cached = await redis.get(key);
    if (!cached) return null;
    try { return JSON.parse(cached); } catch { return null; }
  },

  async setFeedCache(userId: string, posts: any[], cursor?: string): Promise<void> {
    const key = `feed:${userId}:${cursor ?? 'first'}`;
    await redis.setex(key, 300, JSON.stringify(posts)); // 5 dakika
  },

  async invalidateFeedCache(userId: string): Promise<void> {
    // Tüm feed cursor'larını sil — pattern match (Redis 6+ UNLINK destekli)
    const keys = await (redis as any).keys(`feed:${userId}:*`);
    if (keys && keys.length > 0) {
      await redis.del(...keys);
    }
  },

  // ─── Explore / Keşfet Cache ───────────────────────────────────────────────

  async getExploreCache(category: string, cursor?: string): Promise<any[] | null> {
    const key = `explore:${category}:${cursor ?? 'first'}`;
    const cached = await redis.get(key);
    if (!cached) return null;
    try { return JSON.parse(cached); } catch { return null; }
  },

  async setExploreCache(category: string, posts: any[], cursor?: string): Promise<void> {
    const key = `explore:${category}:${cursor ?? 'first'}`;
    await redis.setex(key, 300, JSON.stringify(posts)); // 5 dakika
  },

  // ─── Genel invalidasyon ───────────────────────────────────────────────────

  /** Bir gönderi güncellendiğinde/silindiğinde ilgili tüm cache'leri temizle */
  async invalidatePostCaches(postId: string, authorId: string): Promise<void> {
    await redis.del(`post:likes:${postId}`);
    // Feed cache temizle
    const feedKeys = await (redis as any).keys(`feed:${authorId}:*`);
    if (feedKeys && feedKeys.length > 0) await redis.del(...feedKeys);
    // Explore cache'leri de temizle
    const exploreKeys = await (redis as any).keys('explore:*');
    if (exploreKeys && exploreKeys.length > 0) await redis.del(...exploreKeys);
  },
};
