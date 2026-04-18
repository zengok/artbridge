import prisma from '../config/database';
import { notificationService } from './notification.service';
import { cacheService } from './cache.service';

export const likeService = {
  /**
   * Beğeni toggle - varsa kaldır, yoksa ekle
   * Transaction ile likeCount'u güncel tutar
   */
  async toggleLike(userId: string, postId: string) {
    // Post var mı kontrol et
    const post = await prisma.post.findUnique({
      where: { id: postId, isActive: true },
      select: { id: true, userId: true, likeCount: true },
    });
    
    if (!post) {
      throw new Error('Gönderi bulunamadı');
    }
    
    // Mevcut beğeniyi kontrol et
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_postId: { userId, postId },
      },
    });
    
    if (existingLike) {
      // UNLIKE - beğeniyi kaldır ve sayıyı azalt
      const result = await prisma.$transaction([
        prisma.like.delete({
          where: { userId_postId: { userId, postId } },
        }),
        prisma.post.update({
          where: { id: postId },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        }),
      ]);

      // Cache güncelle
      await cacheService.setUserLikeStatus(userId, postId, false);
      await cacheService.setLikeCount(postId, result[1].likeCount);

      return { liked: false, likeCount: result[1].likeCount };
    } else {
      // LIKE - beğeni ekle ve sayıyı artır
      const result = await prisma.$transaction([
        prisma.like.create({
          data: { userId, postId },
        }),
        prisma.post.update({
          where: { id: postId },
          data: { likeCount: { increment: 1 } },
          select: { likeCount: true },
        }),
      ]);

      // Cache güncelle
      await cacheService.setUserLikeStatus(userId, postId, true);
      await cacheService.setLikeCount(postId, result[1].likeCount);

      if (post.userId !== userId) {
        const actor = await prisma.user.findUnique({
          where: { id: userId },
          select: { displayName: true },
        });

        await notificationService.create({
          userId: post.userId,
          actorId: userId,
          type: 'LIKE',
          title: '❤️ Yeni Beğeni',
          body: `${actor?.displayName} gönderini beğendi`,
          referenceId: postId,
        });
      }

      return { liked: true, likeCount: result[1].likeCount };
    }
  },
  
  /**
   * Bir gönderiyi beğenen kullanıcıları listele
   */
  async getPostLikers(postId: string, limit: number = 30) {
    const likes = await prisma.like.findMany({
      where: { postId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });
    
    return likes.map((like) => like.user);
  },
};

export default likeService;
