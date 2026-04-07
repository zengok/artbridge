import { Router, Request, Response, NextFunction } from 'express';
import * as postController from '../controllers/post.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createPostSchema, updatePostSchema } from '../validators/post.validator';
import { reportSchema } from '../validators/report.validator';
import { verifyAccessToken } from '../utils/jwt';
import likeRoutes from './like.routes';
import commentRoutes from './comment.routes';

const router = Router();

const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = verifyAccessToken(token);
    } catch (e) {
      // ignore - token is optional
    }
  }
  next();
};

// Public routes
router.get('/feed', authenticate, postController.getFeed);
router.get('/explore', optionalAuth, postController.getExplore);
router.get('/category/:category', optionalAuth, postController.getPostsByCategory);
router.get('/search', optionalAuth, postController.searchPosts);
router.get('/:id', optionalAuth, postController.getPostById);

// Protected routes
router.post('/', authenticate, validate(createPostSchema), postController.createPost);
router.put('/:id', authenticate, validate(updatePostSchema), postController.updatePost);
router.delete('/:id', authenticate, postController.deletePost);

// Share and Report
router.post('/:id/share', authenticate, postController.incrementShareCount);
router.post('/:id/report', authenticate, validate(reportSchema), postController.reportPost);

// Nested routes
router.use('/:postId', likeRoutes);
router.use('/:postId/comments', commentRoutes);

export default router;
