import prisma from '../config/database';
import { ArtCategory } from '@prisma/client';

interface CreatePostData {
  userId: string;
  category: ArtCategory;
  title: string;
  description?: string;
  mediaUrls: string[];
  thumbnailUrl?: string;
  mediaType?: string;
}

interface GetFeedOptions {
  userId?: string;
  cursor?: string;
  limit?: number;
}

interface GetExploreOptions {
  category?: ArtCategory;
  cursor?: string;
  limit?: number;
}

export const postService = {
  // Yeni gönderi oluştur
  async createPost(data: CreatePostData) {
    const post = await prisma.post.create({
      data: {
        userId: data.userId,
        category: data.category,
        title: data.title,
        description: data.description,
        mediaUrls: data.mediaUrls as any,
        thumbnailUrl: data.thumbnailUrl,
        mediaType: data.mediaType || 'image',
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
    });
    
    return post;
  },
  
  // Gönderi detayı
  async getPostById(postId: string, currentUserId?: string) {
    const post = await prisma.post.findUnique({
      where: { id: postId, isActive: true },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            bio: true,
          },
        },
      },
    });
    
    if (!post) return null;
    
    // Mevcut kullanıcı beğenmiş mi?
    let isLiked = false;
    if (currentUserId) {
      const like = await prisma.like.findUnique({
        where: {
          userId_postId: {
            userId: currentUserId,
            postId: post.id,
          },
        },
      });
      isLiked = !!like;
    }
    
    return {
      ...post,
      isLiked,
    };
  },
  
  // Feed - takip edilenler + popüler
  async getFeed(options: GetFeedOptions) {
    const limit = Math.min(options.limit || 20, 50);
    const { userId, cursor } = options;
    
    // Takip edilen kullanıcıları bul
    let followingIds: string[] = [];
    if (userId) {
      const follows = await prisma.follow.findMany({
        where: { followerId: userId },
        select: { followingId: true },
      });
      followingIds = follows.map((f) => f.followingId);
    }
    
    // Posts'ları çek: takip edilenler + genel popüler
    const where: any = { isActive: true };
    
    // Eğer takip edilen varsa onları göster, yoksa tüm gönderiler
    // (basit yaklaşım - ilerde geliştirilebilir)
    
    const posts = await prisma.post.findMany({
      where,
      take: limit + 1, // Bir fazla al, nextCursor için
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
      },
    });
    
    const hasMore = posts.length > limit;
    const items = hasMore ? posts.slice(0, limit) : posts;
    const nextCursor = hasMore ? items[items.length - 1].id : null;
    
    // Her gönderi için isLiked bilgisini ekle
    let postsWithLikeStatus = items;
    if (userId) {
      const postIds = items.map((p) => p.id);
      const likes = await prisma.like.findMany({
        where: {
          userId,
          postId: { in: postIds },
        },
        select: { postId: true },
      });
      const likedPostIds = new Set(likes.map((l) => l.postId));
      
      postsWithLikeStatus = items.map((post) => ({
        ...post,
        isLiked: likedPostIds.has(post.id),
      })) as any;
    }
    
    return {
      data: postsWithLikeStatus,
      nextCursor,
      hasMore,
    };
  },
  
  // Keşfet - trend gönderiler
  async getExplore(options: GetExploreOptions) {
    const limit = Math.min(options.limit || 20, 50);
    const { category, cursor } = options;
    
    const where: any = { isActive: true };
    if (category) {
      where.category = category;
    }
    
    const posts = await prisma.post.findMany({
      where,
      take: limit + 1,
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1,
      }),
      orderBy: [
        { likeCount: 'desc' },
        { createdAt: 'desc' },
      ],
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
    });
    
    const hasMore = posts.length > limit;
    const items = hasMore ? posts.slice(0, limit) : posts;
    const nextCursor = hasMore ? items[items.length - 1].id : null;
    
    return {
      data: items,
      nextCursor,
      hasMore,
    };
  },
  
  // Kullanıcının gönderileri
  async getUserPosts(userId: string, cursor?: string, limit: number = 20) {
    const posts = await prisma.post.findMany({
      where: {
        userId,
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
      },
    });
    
    const hasMore = posts.length > limit;
    const items = hasMore ? posts.slice(0, limit) : posts;
    const nextCursor = hasMore ? items[items.length - 1].id : null;
    
    return {
      data: items,
      nextCursor,
      hasMore,
    };
  },
  
  // Gönderi sil (soft delete)
  async deletePost(postId: string, userId: string) {
    const post = await prisma.post.findUnique({
      where: { id: postId },
    });
    
    if (!post) {
      throw new Error('Gönderi bulunamadı');
    }
    
    if (post.userId !== userId) {
      throw new Error('Bu gönderiyi silme yetkiniz yok');
    }
    
    await prisma.post.update({
      where: { id: postId },
      data: { isActive: false },
    });
    
    return { success: true };
  },
  
  // Kategoriye göre say
  async getCategoryCounts() {
    const counts = await prisma.post.groupBy({
      by: ['category'],
      where: { isActive: true },
      _count: true,
    });
    
    return counts.reduce((acc, curr) => {
      acc[curr.category] = curr._count;
      return acc;
    }, {} as Record<string, number>);
  },
};

export default postService;
