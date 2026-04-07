import { Request, Response, NextFunction } from 'express';
import { likeService } from '../services/like.service';
import { sendResponse } from '../utils/response';

export const toggleLike = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const postId = req.params.postId as string;
    
    const result = await likeService.toggleLike(userId, postId);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const getPostLikers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const postId = req.params.postId as string;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const result = await likeService.getPostLikers(postId, cursor, limit);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};
