import { Request, Response } from 'express';
import { likeService } from '../services/like.service';

export const likeController = {
  // POST /api/v1/posts/:postId/like
  async toggleLike(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const { postId } = req.params;
      
      const result = await likeService.toggleLike(userId, postId);
      
      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error('[TOGGLE LIKE ERROR]', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Beğeni işlemi başarısız',
      });
    }
  },
  
  // GET /api/v1/posts/:postId/likers
  async getPostLikers(req: Request, res: Response) {
    try {
      const { postId } = req.params;
      const limit = parseInt(req.query.limit as string) || 30;
      
      const likers = await likeService.getPostLikers(postId, limit);
      
      res.json({
        success: true,
        data: { likers },
      });
    } catch (error) {
      console.error('[GET LIKERS ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Beğenenler yüklenemedi',
      });
    }
  },
};
