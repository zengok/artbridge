import prisma from '../config/database';
import { notificationService } from './notification.service';

export const shareService = {
  /**
   * Paylaşımı kaydet — Share tablosuna yaz + shareCount artır + bildirim gönder
   */
  async incrementShareCount(postId: string, userId?: string, platform = 'internal') {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, userId: true }
    });

    if (!post) throw new Error('Gönderi bulunamadı');

    // Atomic: Share kaydı oluştur + shareCount artır
    const [, upd] = await prisma.$transaction([
      // Share tablosuna kayıt — aynı kullanıcı aynı gönderiyi çok kez paylaşabilir (platform ayrımı)
      prisma.share.create({
        data: {
          postId,
          userId: userId ?? post.userId, // anonim paylaşımda gönderi sahibi kullanılır
          platform,
        },
      }),
      prisma.post.update({
        where: { id: postId },
        data: { shareCount: { increment: 1 } },
        select: { shareCount: true },
      }),
    ]);

    // Bildirim — sadece başkası paylaştıysa
    if (userId && post.userId !== userId) {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { displayName: true } });
      await notificationService.create({
        userId: post.userId,
        type: 'SHARE',
        title: '🔗 Gönderi Paylaşıldı',
        body: `${user?.displayName || 'Birisi'} gönderinizi paylaştı`,
        referenceId: postId,
        actorId: userId,
      });
    }

    return { shareCount: upd.shareCount };
  },

  /** Bir gönderinin paylaşım geçmişini getir */
  async getShareHistory(postId: string, limit = 20) {
    return prisma.share.findMany({
      where: { postId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        platform: true,
        createdAt: true,
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });
  },

  /** Kullanıcının paylaştığı gönderileri getir */
  async getUserShares(userId: string, cursor?: string, limit = 20) {
    return prisma.share.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      select: {
        id: true,
        platform: true,
        createdAt: true,
        post: {
          select: {
            id: true, title: true, thumbnailUrl: true, likeCount: true,
            user: { select: { id: true, username: true, displayName: true } },
          },
        },
      },
    });
  },
};
