import { Request, Response } from 'express';
import { commentService } from '../services/comment.service';
import { z } from 'zod';

const createCommentSchema = z.object({
  content: z.string().min(1, 'Yorum boş olamaz').max(1000),
  parentId: z.string().uuid().optional().nullable(),
});

export async function createComment(req: Request, res: Response) {
  try {
    const userId = (req as any).user.userId;
    const postId = req.params.postId as string;
    const data = createCommentSchema.parse(req.body);
    
    const comment = await commentService.createComment(
      userId,
      postId,
      data.content,
      data.parentId || undefined
    );
    
    res.status(201).json({
      success: true,
      data: { comment },
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: error.errors[0].message,
      });
    }
    res.status(400).json({
      success: false,
      error: error.message || 'Yorum eklenemedi',
    });
  }
}

export async function getPostComments(req: Request, res: Response) {
  try {
    const postId = req.params.postId as string;
    const cursor = req.query.cursor as string | undefined;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const result = await commentService.getPostComments(postId, cursor, limit);
    
    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Yorumlar yüklenemedi',
    });
  }
}

export async function deleteComment(req: Request, res: Response) {
  try {
    const userId = (req as any).user.userId;
    const commentId = req.params.commentId as string;
    
    await commentService.deleteComment(commentId, userId);
    
    res.json({ success: true, message: 'Yorum silindi' });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      error: error.message || 'Yorum silinemedi',
    });
  }
}

// Stub functions to prevent crashes in comment.routes.ts
export async function getCommentReplies(req: Request, res: Response) {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
}

export async function reportComment(req: Request, res: Response) {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
}

// Keep the object export for backward compatibility
export const commentController = {
  createComment,
  getPostComments,
  deleteComment,
  getCommentReplies,
  reportComment,
};
