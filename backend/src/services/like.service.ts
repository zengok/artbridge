import prisma from '../config/database';
import { cacheService } from './cache.service';
import { notificationService } from './notification.service';

export const likeService = {
  async toggleLike(userId: string, postId: string) {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, userId: true, likeCount: true }
    });

    if (!post) throw new Error('Gönderi bulunamadı');

    const existingLike = await prisma.like.findUnique({
      where: { userId_postId: { userId, postId } }
    });

    let liked = false;
    let newLikeCount = post.likeCount;

    await prisma.$transaction(async (tx) => {
      if (existingLike) {
        await tx.like.delete({
          where: { userId_postId: { userId, postId } }
        });
        const upd = await tx.post.update({
          where: { id: postId },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true }
        });
        newLikeCount = upd.likeCount;
        liked = false;
      } else {
        await tx.like.create({
          data: { userId, postId }
        });
        const upd = await tx.post.update({
          where: { id: postId },
          data: { likeCount: { increment: 1 } },
          select: { likeCount: true }
        });
        newLikeCount = upd.likeCount;
        liked = true;
      }
    });

    await cacheService.invalidateLikeCache(userId, postId);

    if (liked && post.userId !== userId) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      await notificationService.createNotification({
        userId: post.userId,
        type: 'LIKE',
        title: '❤️ Yeni Beğeni',
        body: `${user?.displayName || 'Birisi'} gönderinizi beğendi`,
        referenceId: postId,
        actorId: userId
      });
    }

    return { liked, likeCount: newLikeCount };
  },

  async getPostLikers(postId: string, cursor?: string, limit: number = 20) {
    const likes = await prisma.like.findMany({
      where: { postId },
      take: limit + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, displayName: true, username: true, avatarUrl: true }
        }
      }
    });

    let nextCursor: string | null = null;
    let hasMore = false;

    if (likes.length > limit) {
      hasMore = true;
      const nextItem = likes.pop();
      nextCursor = nextItem!.id;
    }

    return {
      data: likes.map(l => l.user),
      nextCursor,
      hasMore
    };
  },

  async checkLikeStatus(userId: string, postIds: string[]) {
    return cacheService.checkBatchLikeStatus(userId, postIds);
  }
};
