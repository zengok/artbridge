import { Request, Response } from 'express';
import { postService } from '../services/post.service';
import { createPostSchema } from '../validators/post.validator';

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
      const cursor = req.query.cursor as string | undefined;
      const limit = parseInt(String(req.query.limit)) || 20;
      const cursorStr = cursor ? String(cursor) : undefined;
      const result = await postService.getFeed({ userId, cursor: cursorStr, limit });
      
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
      const category = req.query.category as any;
      const cursor = req.query.cursor ? String(req.query.cursor) : undefined;
      const limit = parseInt(String(req.query.limit)) || 20;
      
      const result = await postService.getExplore({ category, cursor, limit });
      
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
      const post = await postService.getPostById(req.params.id as string, userId);
      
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
      await postService.deletePost(req.params.id as string, userId);
      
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
      const userId = req.params.userId as string;
      const cursor = req.query.cursor as string | undefined;
      const limit = parseInt(req.query.limit as string) || 20;
      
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
