import { Router, Request, Response, NextFunction } from 'express';
import * as userController from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { updateProfileSchema } from '../validators/user.validator';
import { verifyAccessToken } from '../utils/jwt';
import { followLimiter } from '../middleware/rateLimiter.middleware';

const router = Router();

const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = verifyAccessToken(token);
    } catch (e) {
      // ignore
    }
  }
  next();
};

// Search (must be before /:id)
router.get('/search', optionalAuth, userController.searchUsers);

// Me routes
router.get('/me', authenticate, userController.getMyProfile);
router.put('/me', authenticate, validate(updateProfileSchema), userController.updateProfile);
router.put('/me/avatar', authenticate, userController.updateMyAvatar);
router.get('/me/notification-preferences', authenticate, userController.getNotificationPreferences);
router.put('/me/notification-preferences', authenticate, userController.updateNotificationPreferences);
router.delete('/me', authenticate, userController.deleteMyAccount);

// User Profile
router.get('/:id', optionalAuth, userController.getUserProfile);
router.get('/:id/posts', optionalAuth, userController.getUserPosts);

// Follow System
router.post('/:id/follow', authenticate, followLimiter, userController.followUser);
router.delete('/:id/follow', authenticate, userController.unfollowUser);
router.get('/:id/followers', optionalAuth, userController.getFollowers);
router.get('/:id/following', optionalAuth, userController.getFollowing);

export default router;
