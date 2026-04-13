import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { postController } from '../controllers/post.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/me', authenticate, userController.getMyProfile);
router.put('/me', authenticate, userController.updateProfile);
// search endpoint /me ve /:id'den ÖNCE gelmeli (route çakışmasını önler)
router.get('/search', optionalAuth, userController.searchUsers);
router.get('/:id', optionalAuth, userController.getUserProfile);
router.get('/:userId/posts', postController.getUserPosts);
router.post('/:id/follow', authenticate, userController.followUser);
router.delete('/:id/follow', authenticate, userController.unfollowUser);

export default router;
