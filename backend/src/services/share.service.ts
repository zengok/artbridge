import prisma from '../config/database';
import { notificationService } from './notification.service';

export const shareService = {
  async incrementShareCount(postId: string, userId?: string) {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, userId: true }
    });

    if (!post) throw new Error('Gönderi bulunamadı');

    const upd = await prisma.post.update({
      where: { id: postId },
      data: { shareCount: { increment: 1 } },
      select: { shareCount: true }
    });

    if (userId && post.userId !== userId) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      await notificationService.createNotification({
        userId: post.userId,
        type: 'SHARE',
        title: '🔗 Gönderi Paylaşıldı',
        body: `${user?.displayName || 'Birisi'} gönderinizi paylaştı`,
        referenceId: postId,
        actorId: userId
      });
    }

    return { shareCount: upd.shareCount };
  }
};
