import { Router } from 'express';
import { postController } from '../controllers/post.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';
import { likeController } from '../controllers/like.controller';
import { commentController } from '../controllers/comment.controller';

const router = Router();

// Public endpoints (opsiyonel auth - beğeni durumunu bilmek için)
router.get('/feed', optionalAuth, postController.getFeed);
router.get('/explore', optionalAuth, postController.getExplore);
router.get('/:id', optionalAuth, postController.getPostById);

// Protected endpoints
router.post('/', authenticate, postController.createPost);
router.delete('/:id', authenticate, postController.deletePost);

// Like endpoints
router.post('/:postId/like', authenticate, likeController.toggleLike);
router.get('/:postId/likers', likeController.getPostLikers);

// Comment endpoints
router.post('/:postId/comments', authenticate, commentController.createComment);
router.get('/:postId/comments', commentController.getPostComments);
router.delete('/comments/:commentId', authenticate, commentController.deleteComment);

export default router;
