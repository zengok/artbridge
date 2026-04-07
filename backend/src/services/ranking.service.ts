import prisma from '../config/database';
import redis from '../config/redis';
import { notificationService } from './notification.service';
import { ArtCategory } from '@prisma/client';

export const rankingService = {
  async calculateMonthlyRankings() {
    const today = new Date();
    const currentMonth = today.getMonth() + 1; // 1-12
    const currentYear = today.getFullYear();

    // Start of month
    const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59, 999);

    const categories = Object.values(ArtCategory);

    for (const category of categories) {
      // Find top posts for this category in the current month
      const posts = await prisma.post.findMany({
        where: {
          category,
          isActive: true,
          createdAt: {
            gte: startOfMonth,
            lte: endOfMonth
          }
        },
        select: {
          id: true,
          userId: true,
          likeCount: true,
          commentCount: true,
          shareCount: true
        }
      });

      if (posts.length === 0) continue;

      // Calculate scores
      const scoredPosts = posts.map(post => {
        const score = (post.likeCount * 0.5) + (post.commentCount * 0.3) + (post.shareCount * 0.2);
        return { ...post, score };
      });

      // Sort by score descending
      scoredPosts.sort((a, b) => b.score - a.score);

      // Take top 10
      const top10 = scoredPosts.slice(0, 10);

      // Clean existing rankings for this month/year/category if we are recalculating
      await prisma.monthlyRanking.deleteMany({
        where: { category, month: currentMonth, year: currentYear }
      });

      for (let i = 0; i < top10.length; i++) {
        const post = top10[i];
        const rank = i + 1;

        await prisma.monthlyRanking.create({
          data: {
            postId: post.id,
            userId: post.userId,
            category,
            month: currentMonth,
            year: currentYear,
            rank,
            score: post.score,
            totalLikes: post.likeCount,
            totalComments: post.commentCount,
            totalShares: post.shareCount
          }
        });

        // Notifications
        if (rank === 1) {
          await notificationService.createNotification({
            userId: post.userId,
            type: 'RANKING',
            title: '🏆 Tebrikler!',
            body: `Gönderiniz ${category} kategorisinde 1. sırada!`,
            referenceId: post.id
          });
        } else if (rank <= 3) {
          await notificationService.createNotification({
            userId: post.userId,
            type: 'RANKING',
            title: '🏆 Podyum!',
            body: `Gönderiniz ${category} kategorisinde ${rank}. sırada yer aldı!`,
            referenceId: post.id
          });
        }
      }

      // Invalidate cache
      await redis.del(`rankings:${category}:${currentYear}:${currentMonth}`);
    }
  },

  async getCurrentMonthRankings(category: ArtCategory) {
    const today = new Date();
    const month = today.getMonth() + 1;
    const year = today.getFullYear();
    
    return this.getRankingHistory(category, month, year);
  },

  async getRankingHistory(category: ArtCategory, month: number, year: number) {
    const cacheKey = `rankings:${category}:${year}:${month}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    const rankings = await prisma.monthlyRanking.findMany({
      where: { category, month, year },
      orderBy: { rank: 'asc' },
      include: {
        post: {
          select: { id: true, title: true, thumbnailUrl: true, mediaUrls: true, category: true, likeCount: true, commentCount: true }
        },
        user: {
          select: { id: true, displayName: true, username: true, avatarUrl: true }
        }
      }
    });

    await redis.setex(cacheKey, 3600, JSON.stringify(rankings)); // Cache for 1 hour

    return rankings;
  }
};
