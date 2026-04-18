import prisma from '../config/database';
import { ArtCategory } from '@prisma/client';
import redis from '../config/redis';

interface CreatePostData {
  userId: string;
  category: ArtCategory;
  title: string;
  description?: string;
  mediaUrls: string[];
  thumbnailUrl?: string;
  mediaType?: string;
  contentType?: 'POST' | 'REEL';
}

interface GetReelsOptions {
  userId?: string;
  cursor?: string;
  limit?: number;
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
        contentType: data.contentType || 'POST',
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

    // Mevcut kullanıcı beğenmiş mi? Kaydetmiş mi?
    let isLiked = false;
    let isSaved = false;
    if (currentUserId) {
      const [like, saved] = await Promise.all([
        prisma.like.findUnique({
          where: { userId_postId: { userId: currentUserId, postId: post.id } },
        }),
        prisma.savedPost.findUnique({
          where: { userId_postId: { userId: currentUserId, postId: post.id } },
        }),
      ]);
      isLiked = !!like;
      isSaved = !!saved;
    }

    return { ...post, isLiked, isSaved };
  },
  
  // Feed - takip edilenler önce, sonra keşfet tarzı popüler gönderiler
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

    // Feed filtresi: giriş yapmış ve takip edilen varsa onların gönderileri,
    // yoksa (yeni kullanıcı / misafir) tüm aktif gönderiler
    const where: any = {
      isActive: true,
      ...(userId && followingIds.length > 0
        ? { userId: { in: [...followingIds, userId] } }
        : {}),
    };

    const posts = await prisma.post.findMany({
      where,
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, username: true, displayName: true, avatarUrl: true },
        },
      },
    });

    const hasMore = posts.length > limit;
    const items = hasMore ? posts.slice(0, limit) : posts;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    // Batch isLiked + isSaved kontrolü
    if (userId) {
      const postIds = items.map((p) => p.id);

      const [likes, saved] = await Promise.all([
        prisma.like.findMany({
          where: { userId, postId: { in: postIds } },
          select: { postId: true },
        }),
        prisma.savedPost.findMany({
          where: { userId, postId: { in: postIds } },
          select: { postId: true },
        }),
      ]);

      const likedSet = new Set(likes.map((l) => l.postId));
      const savedSet = new Set(saved.map((s) => s.postId));

      return {
        data: items.map((post) => ({
          ...post,
          isLiked: likedSet.has(post.id),
          isSaved: savedSet.has(post.id),
        })),
        nextCursor,
        hasMore,
      };
    }

    return {
      data: items.map((post) => ({ ...post, isLiked: false, isSaved: false })),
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

    return { data: items.map((p) => ({ ...p, isLiked: false, isSaved: false })), nextCursor, hasMore };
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
  
  // Gönderi güncelle (başlık, açıklama, kategori)
  async updatePost(
    postId: string,
    userId: string,
    data: { title?: string; description?: string; category?: ArtCategory }
  ) {
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new Error('Gönderi bulunamadı');
    if (post.userId !== userId) throw new Error('Bu gönderiyi düzenleme yetkiniz yok');

    return prisma.post.update({
      where: { id: postId },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.category && { category: data.category }),
      },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });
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
  
  // ── Görüntüleme sayısı artır (Redis ile spam koruması — 10 dk/kullanıcı) ────
  async incrementView(postId: string, userId?: string) {
    const post = await prisma.post.findUnique({ where: { id: postId }, select: { userId: true } });
    if (!post) return;
    // Kendi gönderisini görüntüleme sayılmasın
    if (userId && post.userId === userId) return;

    // Aynı kullanıcı/IP 10 dakika içinde tekrar saydırmasın
    const dedupeKey = `view:${postId}:${userId ?? 'anon'}`;
    const alreadySeen = await redis.get(dedupeKey);
    if (alreadySeen) return;

    // 10 dakika süreyle kilitle
    await redis.setex(dedupeKey, 600, '1');
    await prisma.post.update({ where: { id: postId }, data: { viewCount: { increment: 1 } } });
  },

  // ── Kaydedilen gönderiler ──────────────────────────────────────────────────
  async getSavedPosts(userId: string, cursor?: string, limit: number = 20) {
    const items = await prisma.savedPost.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      select: {
        id: true,
        createdAt: true,
        post: {
          select: {
            id: true,
            title: true,
            description: true,
            thumbnailUrl: true,
            mediaUrls: true,
            mediaType: true,
            category: true,
            likeCount: true,
            commentCount: true,
            shareCount: true,
            viewCount: true,
            createdAt: true,
            user: {
              select: { id: true, username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    const hasMore = items.length > limit;
    const data = hasMore ? items.slice(0, limit) : items;
    const nextCursor = hasMore ? data[data.length - 1]?.id : null;
    return { data: data.map(i => ({ ...i.post, savedAt: i.createdAt })), nextCursor, hasMore };
  },

  // ── Kaydet / Kaldır (toggle) ───────────────────────────────────────────────
  async toggleSave(postId: string, userId: string): Promise<{ saved: boolean }> {
    const existing = await prisma.savedPost.findUnique({
      where: { userId_postId: { userId, postId } },
    });

    if (existing) {
      await prisma.savedPost.delete({ where: { userId_postId: { userId, postId } } });
      return { saved: false };
    } else {
      const post = await prisma.post.findUnique({ where: { id: postId, isActive: true } });
      if (!post) throw new Error('Gönderi bulunamadı');
      await prisma.savedPost.create({ data: { userId, postId } });
      return { saved: true };
    }
  },

  // ── Gönderi arama ────────────────────────────────────────────────────────
  async searchPosts(query: string, category?: ArtCategory, cursor?: string, limit = 20) {
    const posts = await prisma.post.findMany({
      where: {
        isActive: true,
        ...(category ? { category } : {}),
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: [{ likeCount: 'desc' }, { createdAt: 'desc' }],
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    const hasMore = posts.length > limit;
    const items = hasMore ? posts.slice(0, limit) : posts;
    const nextCursor = hasMore ? items[items.length - 1].id : undefined;

    return {
      items: items.map((p) => ({ ...p, isLiked: false, isSaved: false })),
      nextCursor,
      hasMore,
    };
  },

  // ── Reels feed ───────────────────────────────────────────────────────────
  async getReels(options: GetReelsOptions) {
    const limit = Math.min(options.limit || 15, 30);
    const { userId, cursor } = options;

    const posts = await (prisma.post as any).findMany({
      where: {
        isActive: true,
        contentType: 'REEL',
        processingStatus: 'READY',
        mediaType: 'video',
      },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    const hasMore = posts.length > limit;
    const items: any[] = hasMore ? posts.slice(0, limit) : posts;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    if (userId && items.length > 0) {
      const postIds = items.map((p: any) => p.id);
      const [likes, saved] = await Promise.all([
        prisma.like.findMany({
          where: { userId, postId: { in: postIds } },
          select: { postId: true },
        }),
        prisma.savedPost.findMany({
          where: { userId, postId: { in: postIds } },
          select: { postId: true },
        }),
      ]);
      const likedSet = new Set(likes.map((l) => l.postId));
      const savedSet = new Set(saved.map((s) => s.postId));
      return {
        data: items.map((p) => ({ ...p, isLiked: likedSet.has(p.id), isSaved: savedSet.has(p.id) })),
        nextCursor,
        hasMore,
      };
    }

    return {
      data: items.map((p) => ({ ...p, isLiked: false, isSaved: false })),
      nextCursor,
      hasMore,
    };
  },

  // ── Kategoriye göre say ──────────────────────────────────────────────────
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
