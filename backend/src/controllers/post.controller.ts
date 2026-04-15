import { Request, Response } from 'express';
import { ArtCategory } from '@prisma/client';
import { postService } from '../services/post.service';
import { createPostSchema } from '../validators/post.validator';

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
      console.error('[CREATE POST ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Gönderi oluşturulurken bir hata oluştu',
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
      console.error('[GET FEED ERROR]', error);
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
      console.error('[GET EXPLORE ERROR]', error);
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
      console.error('[GET POST ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Gönderi yüklenirken hata oluştu',
      });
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
      console.error('[DELETE POST ERROR]', error);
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
      console.error('[GET USER POSTS ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Gönderiler yüklenirken hata oluştu',
      });
    }
  },
};
