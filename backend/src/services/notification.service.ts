import prisma from '../config/database';
import redis from '../config/redis';
import { pushNotificationService } from './pushNotification.service';
import logger from '../utils/logger';

export type NotificationType = 'LIKE' | 'COMMENT' | 'REPLY' | 'FOLLOW' | 'SHARE' | 'RANKING' | 'SYSTEM';

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  referenceId?: string;
  actorId?: string;
}

export const notificationService = {
  async createNotification(data: CreateNotificationData) {
    if (data.actorId && data.actorId === data.userId) {
      return; // Stop self-notifications
    }

    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        body: data.body,
        referenceId: data.referenceId,
        actorId: data.actorId,
      }
    });

    await redis.incr(`user:unread:${data.userId}`);
    
    // Send Push Notification
    try {
      let screen = '/notifications';
      if (['LIKE', 'COMMENT', 'REPLY', 'SHARE'].includes(data.type) && data.referenceId) {
        screen = `/post/${data.referenceId}`;
      } else if (data.type === 'FOLLOW' && data.actorId) {
        screen = `/profile/${data.actorId}`;
      }

      await pushNotificationService.sendToUser(data.userId, {
        title: data.title,
        body: data.body,
        data: {
          type: data.type,
          referenceId: data.referenceId || '',
          notificationId: notification.id,
          screen
        }
      });
    } catch (error) {
      logger.error('Push notification failed', { error, userId: data.userId });
    }

    return notification;
  },

  async getUserNotifications(userId: string, cursor?: string, limit: number = 20) {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      take: limit + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        actor: {
          select: {
            id: true,
            displayName: true,
            username: true,
            avatarUrl: true
          }
        }
      }
    });

    let nextCursor: string | null = null;
    let hasMore = false;

    if (notifications.length > limit) {
      hasMore = true;
      const nextItem = notifications.pop();
      nextCursor = nextItem!.id;
    }

    return { data: notifications, nextCursor, hasMore };
  },

  async markAsRead(userId: string, notificationId: string) {
    const notif = await prisma.notification.findUnique({ where: { id: notificationId } });
    if (!notif || notif.userId !== userId || notif.isRead) return;

    await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true }
    });

    const currentUnread = await this.getUnreadCount(userId);
    if (currentUnread > 0) {
      await redis.decr(`user:unread:${userId}`);
    }
  },

  async markAllAsRead(userId: string) {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true }
    });
    await redis.set(`user:unread:${userId}`, 0);
  },

  async getUnreadCount(userId: string): Promise<number> {
    const cached = await redis.get(`user:unread:${userId}`);
    if (cached !== null) return parseInt(cached, 10);

    const count = await prisma.notification.count({ where: { userId, isRead: false } });
    await redis.setex(`user:unread:${userId}`, 600, count);
    return count;
  },

  async deleteNotification(userId: string, notificationId: string) {
    const notif = await prisma.notification.findUnique({ where: { id: notificationId } });
    if (!notif || notif.userId !== userId) throw new Error('Not found');

    if (!notif.isRead) {
      const currentUnread = await this.getUnreadCount(userId);
      if (currentUnread > 0) {
        await redis.decr(`user:unread:${userId}`);
      }
    }

    await prisma.notification.delete({ where: { id: notificationId } });
  }
};
