import { Router } from 'express';
import * as likeController from '../controllers/like.controller';
import { authenticate } from '../middleware/auth.middleware';

// Note: Mounted at /api/v1/posts/:postId/
const router = Router({ mergeParams: true });

router.post('/like', authenticate, likeController.toggleLike);
router.get('/likers', likeController.getPostLikers);

export default router;
