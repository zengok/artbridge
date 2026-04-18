import prisma from '../config/database';
import { notificationService } from './notification.service';

export const commentService = {
  /**
   * Yeni yorum oluştur
   */
  async createComment(
    userId: string,
    postId: string,
    content: string,
    parentId?: string
  ) {
    // Post var mı kontrol et
    const post = await prisma.post.findUnique({
      where: { id: postId, isActive: true },
    });
    
    if (!post) {
      throw new Error('Gönderi bulunamadı');
    }
    
    // Parent comment kontrolü (reply ise)
    if (parentId) {
      const parent = await prisma.comment.findUnique({
        where: { id: parentId },
      });
      
      if (!parent || parent.postId !== postId) {
        throw new Error('Geçersiz yanıt hedefi');
      }
    }
    
    // İçerik temizliği
    const cleanContent = content.trim().substring(0, 1000);
    
    // Transaction: yorum oluştur + commentCount artır
    const [comment] = await prisma.$transaction([
      prisma.comment.create({
        data: {
          userId,
          postId,
          parentId,
          content: cleanContent,
        },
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
      }),
      prisma.post.update({
        where: { id: postId },
        data: { commentCount: { increment: 1 } },
      }),
    ]);
    
    if (post.userId !== userId) {
      const actor = await prisma.user.findUnique({
        where: { id: userId },
        select: { displayName: true },
      });
      
      await notificationService.create({
        userId: post.userId,
        actorId: userId,
        type: 'COMMENT',
        title: '💬 Yeni Yorum',
        body: `${actor?.displayName} gönderine yorum yaptı`,
        referenceId: postId,
      });
    }
    
    return comment;
  },
  
  /**
   * Bir gönderinin yorumlarını getir (üst düzey)
   */
  async getPostComments(postId: string, cursor?: string, limit: number = 20) {
    const comments = await prisma.comment.findMany({
      where: {
        postId,
        parentId: null, // Sadece üst düzey yorumlar
        isActive: true,
      },
      take: limit + 1,
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1,
      }),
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
        _count: {
          select: { replies: true },
        },
      },
    });
    
    const hasMore = comments.length > limit;
    const items = hasMore ? comments.slice(0, limit) : comments;
    const nextCursor = hasMore ? items[items.length - 1].id : null;
    
    return {
      data: items.map((c) => ({
        ...c,
        replyCount: c._count.replies,
      })),
      nextCursor,
      hasMore,
    };
  },
  
  /**
   * Yorum sil (soft delete)
   * Silme yetkisi: yorum sahibi VEYA gönderi sahibi
   */
  async deleteComment(commentId: string, userId: string) {
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      include: { post: { select: { userId: true } } },
    });

    if (!comment) {
      throw new Error('Yorum bulunamadı');
    }

    // Yorum sahibi veya gönderi sahibi silebilir
    const isCommentOwner = comment.userId === userId;
    const isPostOwner = comment.post?.userId === userId;
    if (!isCommentOwner && !isPostOwner) {
      throw new Error('Bu yorumu silme yetkiniz yok');
    }

    await prisma.$transaction([
      prisma.comment.update({
        where: { id: commentId },
        data: { isActive: false },
      }),
      prisma.post.update({
        where: { id: comment.postId },
        data: { commentCount: { decrement: 1 } },
      }),
    ]);

    return { success: true };
  },
};

export default commentService;
