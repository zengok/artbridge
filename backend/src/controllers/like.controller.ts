import { Request, Response } from 'express';
import { likeService } from '../services/like.service';

// POST /api/v1/posts/:postId/like
export async function toggleLike(req: Request, res: Response) {
  try {
    const userId = (req as any).user.userId;
    const postId = req.params.postId as string;
    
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
}

// GET /api/v1/posts/:postId/likers
export async function getPostLikers(req: Request, res: Response) {
  try {
    const postId = req.params.postId as string;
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
}

// Keep the object export for backward compatibility if needed in post.routes.ts
export const likeController = {
  toggleLike,
  getPostLikers,
};
