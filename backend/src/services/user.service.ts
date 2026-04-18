import prisma from '../config/database';
import { notificationService } from './notification.service';

export const userService = {
  /**
   * Profil bilgilerini getir (istatistiklerle)
   */
  async getUserProfile(userId: string, currentUserId?: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId, isActive: true },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        isVerified: true,
        createdAt: true,
        _count: {
          select: {
            posts: { where: { isActive: true } },
            followers: true,
            following: true,
          },
        },
      },
    });
    
    if (!user) return null;
    
    // Takip durumu kontrol et
    let isFollowing = false;
    if (currentUserId && currentUserId !== userId) {
      const follow = await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: currentUserId,
            followingId: userId,
          },
        },
      });
      isFollowing = !!follow;
    }
    
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      stats: {
        postCount: user._count.posts,
        followerCount: user._count.followers,
        followingCount: user._count.following,
      },
      isFollowing,
      isOwnProfile: currentUserId === userId,
    };
  },
  
  /**
   * Profil güncelle
   */
  async updateProfile(
    userId: string,
    data: {
      displayName?: string;
      bio?: string;
      avatarUrl?: string;
      artCategories?: string[];
    }
  ) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.displayName && { displayName: data.displayName }),
        ...(data.bio !== undefined && { bio: data.bio }),
        ...(data.avatarUrl && { avatarUrl: data.avatarUrl }),
        ...(data.artCategories !== undefined && { artCategories: data.artCategories as any }),
      },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        artCategories: true,
      },
    });

    return user;
  },
  
  /**
   * Kullanıcıyı takip et
   */
  async followUser(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new Error('Kendinizi takip edemezsiniz');
    }
    
    const target = await prisma.user.findUnique({
      where: { id: followingId },
    });
    
    if (!target) {
      throw new Error('Kullanıcı bulunamadı');
    }
    
    // Zaten takip ediyor mu?
    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: { followerId, followingId },
      },
    });
    
    if (existing) {
      return { following: true };
    }
    
    await prisma.follow.create({
      data: { followerId, followingId },
    });
    
    const actor = await prisma.user.findUnique({
      where: { id: followerId },
      select: { displayName: true },
    });
    
    await notificationService.create({
      userId: followingId,
      actorId: followerId,
      type: 'FOLLOW',
      title: '👤 Yeni Takipçi',
      body: `${actor?.displayName} seni takip etmeye başladı`,
      referenceId: followerId,
    });
    
    return { following: true };
  },
  
  /**
   * Takibi bırak
   */
  async unfollowUser(followerId: string, followingId: string) {
    await prisma.follow.deleteMany({
      where: { followerId, followingId },
    });
    return { following: false };
  },

  /**
   * Ham kullanıcı verisini getir (JSON alanlar dahil)
   */
  async getUserRaw(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        notificationPreferences: true,
        privacySettings: true,
      },
    });
  },

  /**
   * Bildirim tercihlerini güncelle
   */
  async updateNotificationPreferences(userId: string, prefs: Record<string, boolean>) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { notificationPreferences: prefs },
      select: { notificationPreferences: true },
    });
    return user.notificationPreferences;
  },

  /**
   * Gizlilik ayarlarını güncelle
   */
  async updatePrivacySettings(userId: string, settings: Record<string, unknown>) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { privacySettings: settings },
      select: { privacySettings: true },
    });
    return user.privacySettings;
  },

  /**
   * Kullanıcı arama (username ve displayName'e göre)
   */
  async searchUsers(query: string, currentUserId?: string, cursor?: string, limit = 20) {
    const users = await prisma.user.findMany({
      where: {
        isActive: true,
        OR: [
          { username: { contains: query, mode: 'insensitive' } },
          { displayName: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        isVerified: true,
        _count: {
          select: { followers: true, posts: { where: { isActive: true } } },
        },
      },
    });

    const hasMore = users.length > limit;
    if (hasMore) users.pop();
    const nextCursor = hasMore ? users[users.length - 1]?.id : undefined;

    // Takip durumunu batch olarak kontrol et
    let followingSet = new Set<string>();
    if (currentUserId && users.length > 0) {
      const userIds = users.map((u) => u.id);
      const follows = await prisma.follow.findMany({
        where: { followerId: currentUserId, followingId: { in: userIds } },
        select: { followingId: true },
      });
      followingSet = new Set(follows.map((f) => f.followingId));
    }

    return {
      items: users.map((u) => ({
        ...u,
        followerCount: u._count.followers,
        postCount: u._count.posts,
        isFollowing: followingSet.has(u.id),
      })),
      nextCursor,
      hasMore,
    };
  },
};

export default userService;
