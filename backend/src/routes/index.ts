import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import postRoutes from './post.routes';
import uploadRoutes from './upload.routes';
import notificationRoutes from './notification.routes';
import rankingRoutes from './ranking.routes';
import deviceTokenRoutes from './deviceToken.routes';
import commentRoutes from './comment.routes';
import likeRoutes from './like.routes';
import healthRoutes from './health.routes';
import storyRoutes from './story.routes';
import messageRoutes from './message.routes';

const router = Router();

router.use('/health', healthRoutes);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/posts', postRoutes);
router.use('/upload', uploadRoutes);
router.use('/notifications', notificationRoutes);
router.use('/rankings', rankingRoutes);
router.use('/device-tokens', deviceTokenRoutes);
router.use('/posts/:postId/comments', commentRoutes);
router.use('/posts/:postId', likeRoutes);
router.use('/stories', storyRoutes);
router.use('/messages', messageRoutes);

export default router;
