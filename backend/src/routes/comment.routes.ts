import { Router } from 'express';
import * as commentController from '../controllers/comment.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createCommentSchema } from '../validators/comment.validator';
import { commentLimiter } from '../middleware/rateLimiter.middleware';
import { reportSchema } from '../validators/report.validator';

const router = Router({ mergeParams: true });

// Mounted at /api/v1/posts/:postId/comments
router.post('/', authenticate, commentLimiter, validate(createCommentSchema), commentController.createComment);
router.get('/', commentController.getPostComments);

// Mounted also separately at /api/v1/comments
router.get('/:commentId/replies', commentController.getCommentReplies);
router.delete('/:commentId', authenticate, commentController.deleteComment);
router.post('/:commentId/report', authenticate, validate(reportSchema), commentController.reportComment);

export default router;
