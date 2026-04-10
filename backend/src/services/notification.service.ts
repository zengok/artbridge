import prisma from '../config/database';

export const notificationService = {
  async create(data: {
    userId: string;
    actorId?: string;
    type: string;
    title: string;
    body?: string;
    referenceId?: string;
  }) {
    if (data.actorId === data.userId) return null;
    
    return prisma.notification.create({
      data: {
        userId: data.userId,
        actorId: data.actorId,
        type: data.type,
        title: data.title,
        body: data.body,
        referenceId: data.referenceId,
      },
    });
  },
  
  async getUserNotifications(userId: string, cursor?: string, limit: number = 20) {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      include: {
        actor: {
          select: { id: true, username: true, displayName: true, avatarUrl: true },
        },
      },
    });
    
    const hasMore = notifications.length > limit;
    const items = hasMore ? notifications.slice(0, limit) : notifications;
    return {
      data: items,
      nextCursor: hasMore ? items[items.length - 1].id : null,
      hasMore,
    };
  },
  
  async getUnreadCount(userId: string): Promise<number> {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  },
  
  async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  },
  
  async markAsRead(userId: string, id: string) {
    return prisma.notification.updateMany({
      where: { id, userId, isRead: false },
      data: { isRead: true },
    });
  },
  
  async deleteNotification(userId: string, id: string) {
    return prisma.notification.deleteMany({
      where: { id, userId },
    });
  },
  
  // Alias for old code
  async createNotification(data: any) {
    return this.create(data);
  }
};
