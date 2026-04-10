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
    }
  ) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.displayName && { displayName: data.displayName }),
        ...(data.bio !== undefined && { bio: data.bio }),
        ...(data.avatarUrl && { avatarUrl: data.avatarUrl }),
      },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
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
};

export default userService;
