import { Request, Response, NextFunction } from 'express';
import { commentService } from '../services/comment.service';
import { sendResponse } from '../utils/response';

export const createComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const postId = req.params.postId as string;
    const { content, parentId } = req.body;
    
    const comment = await commentService.createComment(userId, postId, content, parentId);
    return sendResponse(res, 201, true, comment, 'Yorum eklendi');
  } catch (error) {
    next(error);
  }
};

export const getPostComments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const postId = req.params.postId as string;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const result = await commentService.getPostComments(postId, cursor, limit);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const getCommentReplies = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const commentId = req.params.commentId as string;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const result = await commentService.getCommentReplies(commentId, cursor, limit);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const commentId = req.params.commentId as string;
    const userId = req.user!.userId;
    
    await commentService.deleteComment(commentId, userId);
    return sendResponse(res, 200, true, null, 'Yorum silindi');
  } catch (error) {
    next(error);
  }
};

export const reportComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const commentId = req.params.commentId as string;
    const userId = req.user!.userId;
    const { reason, details } = req.body;
    const { reportService } = require('../services/report.service');
    
    const result = await reportService.reportComment(userId, commentId, reason, details);
    return sendResponse(res, 200, true, result, 'Yorum raporlandı');
  } catch (error) {
    next(error);
  }
};
