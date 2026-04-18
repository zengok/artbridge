import { Request, Response } from 'express';
import { ArtCategory } from '@prisma/client';
import { postService } from '../services/post.service';
import { shareService } from '../services/share.service';
import { videoService } from '../services/video.service';
import logger from '../utils/logger';
import { createPostSchema, createVideoPostSchema } from '../validators/post.validator';

// Safely coerce req.query value (string | string[] | ParsedQs) → string | undefined
const qs = (v: unknown): string | undefined =>
  typeof v === 'string' ? v : Array.isArray(v) ? (v[0] as string) : undefined;

// Safely coerce req.params value (string | string[]) → string
const ps = (v: string | string[]): string =>
  Array.isArray(v) ? v[0] : v;

export const postController = {
  // POST /api/v1/posts
  async createPost(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const data = createPostSchema.parse(req.body);

      const post = await postService.createPost({
        userId,
        ...data,
        description: data.description || undefined,
        thumbnailUrl: data.thumbnailUrl || undefined,
      });

      res.status(201).json({
        success: true,
        data: { post },
      });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: error.errors[0].message,
        });
      }
      logger.error('[CREATE POST ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Gönderi oluşturulurken bir hata oluştu',
      });
    }
  },

  // GET /api/v1/posts/reels
  async getReels(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const cursor = qs(req.query.cursor);
      const limit = parseInt(qs(req.query.limit) ?? '15') || 15;
      const result = await postService.getReels({ userId, cursor, limit });
      res.json({ success: true, data: result });
    } catch (error) {
      logger.error('[GET REELS ERROR]', error);
      res.status(500).json({ success: false, error: 'Reels yüklenirken hata oluştu' });
    }
  },

  // POST /api/v1/posts/video
  // Video post oluştur: önce upload/video/initiate → upload → upload/video/confirm → bu endpoint
  async createVideoPost(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const data = createVideoPostSchema.parse(req.body);

      // 1. Önce boş bir post kaydı oluştur (video metadata olmadan)
      const rawContentType = typeof req.body.contentType === 'string' ? req.body.contentType : 'POST';
      const contentType: 'POST' | 'REEL' = rawContentType === 'REEL' ? 'REEL' : 'POST';

      const post = await postService.createPost({
        userId,
        category: data.category as ArtCategory,
        title: data.title,
        description: data.description || undefined,
        mediaUrls: [],         // video.service.attachToPost dolduracak
        thumbnailUrl: data.thumbnailUrl || undefined,
        mediaType: 'video',
        contentType,
      });

      // 2. Onaylanan videoyu post'a bağla (S3 URL + metadata Post'a yazılır)
      await videoService.attachToPost({
        uploadJobId: data.uploadJobId,
        postId: post.id,
        userId,
      });

      // 3. Güncel post'u dön
      const updatedPost = await postService.getPostById(post.id, userId);

      res.status(201).json({
        success: true,
        data: { post: updatedPost },
      });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: error.errors[0].message,
        });
      }
      logger.error('[CREATE VIDEO POST ERROR]', error);
      res.status(error.statusCode || 500).json({
        success: false,
        error: error.message || 'Video gönderisi oluşturulurken hata oluştu',
      });
    }
  },

  // GET /api/v1/posts/feed
  async getFeed(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const cursor = qs(req.query.cursor);
      const limit = parseInt(qs(req.query.limit) ?? '20') || 20;
      const result = await postService.getFeed({ userId, cursor, limit });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error('[GET FEED ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Feed yüklenirken hata oluştu',
      });
    }
  },

  // GET /api/v1/posts/explore
  async getExplore(req: Request, res: Response) {
    try {
      const category = qs(req.query.category);
      const cursor = qs(req.query.cursor);
      const limit = parseInt(qs(req.query.limit) ?? '20') || 20;

      const result = await postService.getExplore({ category: category as ArtCategory | undefined, cursor, limit });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error('[GET EXPLORE ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Keşfet yüklenirken hata oluştu',
      });
    }
  },

  // GET /api/v1/posts/:id
  async getPostById(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const post = await postService.getPostById(ps(req.params.id), userId);

      if (!post) {
        return res.status(404).json({
          success: false,
          error: 'Gönderi bulunamadı',
        });
      }

      res.json({
        success: true,
        data: { post },
      });
    } catch (error) {
      logger.error('[GET POST ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Gönderi yüklenirken hata oluştu',
      });
    }
  },

  // PATCH /api/v1/posts/:id
  async updatePost(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const postId = ps(req.params.id);
      const { title, description, category } = req.body;

      if (!title && description === undefined && !category) {
        return res.status(400).json({ success: false, error: 'Güncellenecek alan bulunamadı' });
      }

      const post = await postService.updatePost(postId, userId, { title, description, category });
      res.json({ success: true, data: { post } });
    } catch (error: any) {
      logger.error('[UPDATE POST ERROR]', error);
      res.status(400).json({ success: false, error: error.message || 'Gönderi güncellenemedi' });
    }
  },

  // DELETE /api/v1/posts/:id
  async deletePost(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      await postService.deletePost(ps(req.params.id), userId);

      res.json({
        success: true,
        message: 'Gönderi silindi',
      });
    } catch (error: any) {
      logger.error('[DELETE POST ERROR]', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Gönderi silinirken hata oluştu',
      });
    }
  },

  // GET /api/v1/users/:userId/posts
  async getUserPosts(req: Request, res: Response) {
    try {
      const userId = ps(req.params.userId);
      const cursor = qs(req.query.cursor);
      const limit = parseInt(qs(req.query.limit) ?? '20') || 20;

      const result = await postService.getUserPosts(userId, cursor, limit);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error('[GET USER POSTS ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Gönderiler yüklenirken hata oluştu',
      });
    }
  },

  // GET /api/v1/posts/search?q=...&category=...
  async searchPosts(req: Request, res: Response) {
    try {
      const q = qs(req.query.q);
      if (!q || q.trim().length < 2) {
        return res.status(400).json({ success: false, error: 'En az 2 karakter giriniz' });
      }
      const category = qs(req.query.category);
      const cursor = qs(req.query.cursor);
      const limit = parseInt(qs(req.query.limit) ?? '20') || 20;

      const result = await postService.searchPosts(q.trim(), category as ArtCategory | undefined, cursor, limit);
      res.json({ success: true, data: result });
    } catch (error) {
      logger.error('[SEARCH POSTS ERROR]', error);
      res.status(500).json({ success: false, error: 'Arama hatası' });
    }
  },

  // POST /api/v1/posts/:postId/share
  async sharePost(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const postId = ps(req.params.postId);
      const platform = typeof req.body.platform === 'string' ? req.body.platform : 'internal';

      const result = await shareService.incrementShareCount(postId, userId, platform);

      res.json({ success: true, data: result });
    } catch (error: any) {
      logger.error('[SHARE POST ERROR]', error);
      res.status(400).json({ success: false, error: error.message || 'Paylaşım hatası' });
    }
  },

  // POST /api/v1/posts/:postId/save  (toggle)
  async toggleSave(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const postId = ps(req.params.postId);

      const result = await postService.toggleSave(postId, userId);

      res.json({ success: true, data: result });
    } catch (error: any) {
      logger.error('[TOGGLE SAVE ERROR]', error);
      res.status(400).json({ success: false, error: error.message || 'Kaydetme hatası' });
    }
  },

  // GET /api/v1/posts/saved
  async getSavedPosts(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const cursor = qs(req.query.cursor);
      const limit = parseInt(qs(req.query.limit) ?? '20') || 20;

      const result = await postService.getSavedPosts(userId, cursor, limit);

      res.json({ success: true, data: result });
    } catch (error) {
      logger.error('[GET SAVED POSTS ERROR]', error);
      res.status(500).json({ success: false, error: 'Kaydedilen gönderiler yüklenemedi' });
    }
  },

  // POST /api/v1/posts/:postId/view
  async viewPost(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const postId = ps(req.params.postId);
      await postService.incrementView(postId, userId);
      res.json({ success: true });
    } catch {
      res.json({ success: true }); // görüntüleme hatası kritik değil
    }
  },
};
