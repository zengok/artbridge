import { Router } from 'express';
import { postController } from '../controllers/post.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';

const router = Router();

// Public endpoints (opsiyonel auth - beğeni durumunu bilmek için)
router.get('/feed', optionalAuth, postController.getFeed);
router.get('/explore', optionalAuth, postController.getExplore);
router.get('/:id', optionalAuth, postController.getPostById);

// Protected endpoints
router.post('/', authenticate, postController.createPost);
router.delete('/:id', authenticate, postController.deletePost);

export default router;
