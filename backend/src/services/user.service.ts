import prisma from '../config/database';
import { getPaginationOptions, formatPaginatedResponse } from '../utils/pagination';

export const getUserProfile = async (userId: string, currentUserId?: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      _count: {
        select: { posts: { where: { isActive: true } }, followers: true, following: true }
      }
    }
  });

  if (!user) throw new Error('Kullanıcı bulunamadı');

  let isFollowing = false;
  if (currentUserId && currentUserId !== userId) {
    const follow = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: currentUserId, followingId: userId } }
    });
    isFollowing = !!follow;
  }

  const { passwordHash, ...safeUser } = user;

  return {
    ...safeUser,
    stats: {
      postCount: user._count.posts,
      followerCount: user._count.followers,
      followingCount: user._count.following
    },
    isFollowing,
    isOwnProfile: userId === currentUserId
  };
};

export const updateProfile = async (userId: string, data: any) => {
  const { displayName, username, bio, artCategories } = data;
  
  // Check if username is taken by someone else
  if (username) {
    const existing = await prisma.user.findFirst({ where: { username, id: { not: userId } } });
    if (existing) throw new Error('Bu kullanıcı adı zaten alınmış');
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { displayName, username, bio, artCategories },
    select: { id: true, displayName: true, username: true, bio: true, artCategories: true, avatarUrl: true }
  });

  return user;
};

export const updateAvatar = async (userId: string, avatarUrl: string) => {
  return prisma.user.update({
    where: { id: userId },
    data: { avatarUrl },
    select: { id: true, displayName: true, username: true, avatarUrl: true }
  });
};

export const followUser = async (followerId: string, followingId: string) => {
  if (followerId === followingId) throw new Error('Kendinizi takip edemezsiniz');

  const existingFollow = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId, followingId } }
  });

  if (existingFollow) throw new Error('Kullanıcıyı zaten takip ediyorsunuz');
  
  await prisma.follow.create({
    data: { followerId, followingId }
  });
};

export const unfollowUser = async (followerId: string, followingId: string) => {
  const existingFollow = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId, followingId } }
  });

  if (!existingFollow) throw new Error('Kullanıcıyı zaten takip etmiyorsunuz');
  
  await prisma.follow.delete({
    where: { followerId_followingId: { followerId, followingId } }
  });
};

export const getFollowers = async (userId: string, cursor?: string, limit?: number) => {
  const take = limit ? Math.min(limit, 50) : 20;
  const dbOptions = getPaginationOptions(cursor, take);

  const followers = await prisma.follow.findMany({
    where: { followingId: userId },
    orderBy: { createdAt: 'desc' },
    ...dbOptions,
    include: {
      follower: { select: { id: true, displayName: true, username: true, avatarUrl: true } }
    }
  });

  const formatted = followers.map(f => f.follower);
  return formatPaginatedResponse(formatted, take);
};

export const getFollowing = async (userId: string, cursor?: string, limit?: number) => {
  const take = limit ? Math.min(limit, 50) : 20;
  const dbOptions = getPaginationOptions(cursor, take);

  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    orderBy: { createdAt: 'desc' },
    ...dbOptions,
    include: {
      following: { select: { id: true, displayName: true, username: true, avatarUrl: true } }
    }
  });

  const formatted = following.map(f => f.following);
  return formatPaginatedResponse(formatted, take);
};

export const searchUsers = async (query: string, cursor?: string, limit?: number) => {
  const take = limit ? Math.min(limit, 50) : 20;
  const dbOptions = getPaginationOptions(cursor, take);

  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      OR: [
        { displayName: { contains: query, mode: 'insensitive' } },
        { username: { contains: query, mode: 'insensitive' } }
      ]
    },
    select: { id: true, displayName: true, username: true, avatarUrl: true },
    orderBy: { createdAt: 'desc' },
    ...dbOptions
  });

  return formatPaginatedResponse(users, take);
};

export const getNotificationPreferences = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId }
  }) as any;
  if (!user) throw new Error('User not found');
  return user.notificationPreferences;
};

export const updateNotificationPreferences = async (userId: string, preferences: any) => {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { notificationPreferences: preferences } as any
  }) as any;
  return user.notificationPreferences;
};

export const deleteAccount = async (userId: string) => {
  // Cascading deletes on DB level will happen for Likes, Comments, Followers, Notifications, DeviceTokens, Posts
  
  // 1. Delete user record
  await prisma.user.delete({ where: { id: userId } });
  
  // In a full implementation, we'd trigger a background job to delete media from Cloudinary
};
