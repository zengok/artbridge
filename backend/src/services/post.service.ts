import prisma from '../config/database';
import { ArtCategory } from '@prisma/client';
import { getPaginationOptions, formatPaginatedResponse } from '../utils/pagination';

export const createPost = async (userId: string, data: any) => {
  const { title, description, category, mediaUrls, thumbnailUrl } = data;

  const post = await prisma.post.create({
    data: {
      userId,
      title,
      description,
      category,
      mediaUrls,
      thumbnailUrl,
    },
    include: {
      user: {
        select: { displayName: true, username: true, avatarUrl: true }
      }
    }
  });

  return { ...post, isLiked: false };
};

export const getPostById = async (postId: string, currentUserId?: string) => {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      user: {
        select: { displayName: true, username: true, avatarUrl: true }
      }
    }
  });

  if (!post) throw new Error('Gönderi bulunamadı');

  let isLiked = false;
  if (currentUserId) {
    const like = await prisma.like.findUnique({
      where: { userId_postId: { userId: currentUserId, postId } }
    });
    isLiked = !!like;
  }

  return { ...post, isLiked };
};

export const getUserPosts = async (userId: string, cursor?: string, limit?: number, currentUserId?: string) => {
  const take = limit ? Math.min(limit, 50) : 20;
  const dbOptions = getPaginationOptions(cursor, take);

  const posts = await prisma.post.findMany({
    where: { userId, isActive: true },
    orderBy: { createdAt: 'desc' },
    ...dbOptions,
    include: {
      user: { select: { displayName: true, username: true, avatarUrl: true } },
      ...(currentUserId && { likes: { where: { userId: currentUserId }, select: { id: true } } })
    }
  });

  const formattedPosts = posts.map((post: any) => ({
    ...post,
    isLiked: post.likes && post.likes.length > 0
  }));

  return formatPaginatedResponse(formattedPosts, take);
};

export const getFeed = async (userId: string, cursor?: string, limit?: number) => {
  const take = limit ? Math.min(limit, 50) : 20;

  // Since we need custom scoring, we'll fetch a wider pool of raw posts, score them, and then paginate manually. 
  // In a real production app, this would be heavily relying on Redis pre-computed feeds or complex raw SQL.
  // We will do a hybrid approach.
  
  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    select: { followingId: true }
  });
  const followingIds = following.map(f => f.followingId);

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  // 1. Following posts (last 7 days)
  const followingPosts = await prisma.post.findMany({
    where: { userId: { in: followingIds }, isActive: true, createdAt: { gte: sevenDaysAgo } },
    include: { user: { select: { displayName: true, username: true, avatarUrl: true } } }
  });

  // 2. Recommended posts (user's preferred categories, last 14 days, not followed)
  const userOpt = await prisma.user.findUnique({ where: { id: userId }, select: { artCategories: true } });
  const preferredCategories = userOpt?.artCategories || [];
  
  let recommendedPosts: any[] = [];
  if (preferredCategories.length > 0) {
    recommendedPosts = await prisma.post.findMany({
      where: { 
        category: { in: preferredCategories },
        userId: { notIn: [...followingIds, userId] },
        isActive: true,
        createdAt: { gte: fourteenDaysAgo }
      },
      take: 50,
      include: { user: { select: { displayName: true, username: true, avatarUrl: true } } }
    });
  }

  // 3. Explore Random (high score, any category)
  const explorePosts = await prisma.post.findMany({
    where: { 
      userId: { notIn: [...followingIds, userId] }, 
      isActive: true,
      createdAt: { gte: fourteenDaysAgo }
    },
    orderBy: { likeCount: 'desc' },
    take: 30,
    include: { user: { select: { displayName: true, username: true, avatarUrl: true } } }
  });

  // Combine and deduplicate
  const allPostsMap = new Map<string, any>();
  
  const addAndScore = (posts: any[], weightBase: number) => {
    posts.forEach(p => {
      if (!allPostsMap.has(p.id)) {
        const hoursAge = (Date.now() - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
        const recencyBoost = Math.max(0, 1 - (hoursAge / 168)); // Boost recent
        
        let score = (p.likeCount * 0.4) + (p.commentCount * 0.3) + (p.shareCount * 0.1);
        score = (score + recencyBoost * 10) * weightBase;
        
        allPostsMap.set(p.id, { ...p, feedScore: score });
      }
    });
  };

  addAndScore(followingPosts, 1.5); // 60% relative
  addAndScore(recommendedPosts, 1.0); // 30% relative
  addAndScore(explorePosts, 0.5); // 10% relative

  let combinedPosts = Array.from(allPostsMap.values());
  combinedPosts.sort((a, b) => b.feedScore - a.feedScore);

  // Manual cursor pagination
  let startIndex = 0;
  if (cursor) {
    const idx = combinedPosts.findIndex(p => p.id === cursor);
    if (idx !== -1) startIndex = idx + 1;
  }

  const paginatedPosts = combinedPosts.slice(startIndex, startIndex + take);
  let nextCursor: string | null = null;
  let hasMore = false;

  if (startIndex + take < combinedPosts.length) {
    hasMore = true;
    nextCursor = paginatedPosts[paginatedPosts.length - 1].id;
  }

  const { cacheService } = require('./cache.service');
  const postIds = paginatedPosts.map(p => p.id);
  const likeStatusMap = await cacheService.checkBatchLikeStatus(userId, postIds);

  const finalRes = paginatedPosts.map(p => {
    const { feedScore, ...rest } = p;
    return { ...rest, isLiked: !!likeStatusMap[p.id] };
  });

  return { data: finalRes, nextCursor, hasMore };
};

export const getExplore = async (category?: ArtCategory, cursor?: string, limit?: number, currentUserId?: string) => {
  const take = limit ? Math.min(limit, 50) : 20;
  const dbOptions = getPaginationOptions(cursor, take);

  const posts = await prisma.post.findMany({
    where: { 
      isActive: true,
      ...(category && { category }),
      createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
    },
    orderBy: [
      { likeCount: 'desc' },
      { createdAt: 'desc' }
    ],
    ...dbOptions,
    include: {
      user: { select: { displayName: true, username: true, avatarUrl: true } },
      ...(currentUserId && { likes: { where: { userId: currentUserId }, select: { id: true } } })
    }
  });

  const formattedPosts = posts.map((post: any) => ({
    ...post,
    isLiked: post.likes ? post.likes.length > 0 : false
  }));

  return formatPaginatedResponse(formattedPosts, take);
};

export const deletePost = async (postId: string, userId: string) => {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) throw new Error('Gönderi bulunamadı');
  if (post.userId !== userId) throw new Error('Yetkisiz işlem');

  await prisma.post.delete({ where: { id: postId } });
};

export const getPostsByCategory = async (category: string, cursor?: string, limit?: number, currentUserId?: string) => {
  return getExplore(category as ArtCategory, cursor, limit, currentUserId);
};

export const searchPosts = async (query: string, cursor?: string, limit?: number, currentUserId?: string) => {
  const take = limit ? Math.min(limit, 50) : 20;
  const dbOptions = getPaginationOptions(cursor, take);

  const posts = await prisma.post.findMany({
    where: {
      isActive: true,
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } }
      ]
    },
    orderBy: { createdAt: 'desc' },
    ...dbOptions,
    include: {
      user: { select: { displayName: true, username: true, avatarUrl: true } },
      ...(currentUserId && { likes: { where: { userId: currentUserId }, select: { id: true } } })
    }
  });

  const formattedPosts = posts.map((post: any) => ({
    ...post,
    isLiked: post.likes ? post.likes.length > 0 : false
  }));

  return formatPaginatedResponse(formattedPosts, take);
};

export const updatePost = async (postId: string, userId: string, data: any) => {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) throw new Error('Gönderi bulunamadı');
  if (post.userId !== userId) throw new Error('Yetkisiz işlem');

  const { title, description } = data;
  return prisma.post.update({
    where: { id: postId },
    data: { title, description }
  });
};
