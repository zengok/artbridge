import prisma from '../config/database';
import { notificationService } from './notification.service';

export const commentService = {
  async createComment(userId: string, postId: string, content: string, parentId?: string) {
    const post = await prisma.post.findUnique({
      where: { id: postId }
    });

    if (!post) throw new Error('Gönderi bulunamadı');

    if (parentId) {
      const parentComment = await prisma.comment.findUnique({
        where: { id: parentId }
      });
      if (!parentComment || parentComment.postId !== postId) {
        throw new Error('Geçersiz ebeveyn yorum');
      }
    }

    let createdComment: any = null;

    await prisma.$transaction(async (tx) => {
      createdComment = await tx.comment.create({
        data: {
          userId,
          postId,
          content,
          parentId
        },
        include: {
          user: {
            select: { id: true, displayName: true, username: true, avatarUrl: true }
          }
        }
      });

      await tx.post.update({
        where: { id: postId },
        data: { commentCount: { increment: 1 } }
      });
    });

    const actor = createdComment.user;

    // Send notifications
    if (post.userId !== userId) {
      await notificationService.createNotification({
        userId: post.userId,
        type: 'COMMENT',
        title: '💬 Yeni Yorum',
        body: `${actor.displayName} gönderinize yorum yaptı`,
        referenceId: postId,
        actorId: userId
      });
    }

    if (parentId) {
      const parentComment = await prisma.comment.findUnique({ where: { id: parentId } });
      if (parentComment && parentComment.userId !== userId && parentComment.userId !== post.userId) {
        await notificationService.createNotification({
          userId: parentComment.userId,
          type: 'REPLY',
          title: '↩️ Yeni Yanıt',
          body: `${actor.displayName} yorumunuza yanıt verdi`,
          referenceId: postId,
          actorId: userId
        });
      }
    }

    return createdComment;
  },

  async getPostComments(postId: string, cursor?: string, limit: number = 20) {
    const comments = await prisma.comment.findMany({
      where: { postId, parentId: null, isActive: true },
      take: limit + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { createdAt: 'asc' },
      include: {
        user: { select: { id: true, displayName: true, username: true, avatarUrl: true } },
        _count: { select: { replies: { where: { isActive: true } } } },
        replies: {
          where: { isActive: true },
          orderBy: { createdAt: 'asc' },
          take: 3,
          include: {
            user: { select: { id: true, displayName: true, username: true, avatarUrl: true } }
          }
        }
      }
    });

    let nextCursor: string | null = null;
    let hasMore = false;

    if (comments.length > limit) {
      hasMore = true;
      const nextItem = comments.pop();
      nextCursor = nextItem!.id;
    }

    const formattedData = comments.map(c => ({
      ...c,
      replyCount: c._count.replies,
      _count: undefined
    }));

    return { data: formattedData, nextCursor, hasMore };
  },

  async getCommentReplies(commentId: string, cursor?: string, limit: number = 20) {
    const replies = await prisma.comment.findMany({
      where: { parentId: commentId, isActive: true },
      take: limit + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { createdAt: 'asc' },
      include: {
        user: { select: { id: true, displayName: true, username: true, avatarUrl: true } }
      }
    });

    let nextCursor: string | null = null;
    let hasMore = false;

    if (replies.length > limit) {
      hasMore = true;
      const nextItem = replies.pop();
      nextCursor = nextItem!.id;
    }

    return { data: replies, nextCursor, hasMore };
  },

  async deleteComment(commentId: string, userId: string) {
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
    });

    if (!comment || comment.userId !== userId) {
      throw new Error('Yorum bulunamadı veya yetkiniz yok');
    }

    await prisma.$transaction(async (tx) => {
      // Soft delete the comment itself
      await tx.comment.update({
        where: { id: commentId },
        data: { isActive: false }
      });

      // Soft delete all replies if it's a parent comment
      if (!comment.parentId) {
        await tx.comment.updateMany({
          where: { parentId: commentId },
          data: { isActive: false }
        });
      }

      // Recalculate post comment count
      const activeCommentsCount = await tx.comment.count({
        where: { postId: comment.postId, isActive: true }
      });

      await tx.post.update({
        where: { id: comment.postId },
        data: { commentCount: activeCommentsCount }
      });
    });
  }
};
