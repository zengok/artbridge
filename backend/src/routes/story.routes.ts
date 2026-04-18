import { Router } from 'express';
import { storyController } from '../controllers/story.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';

const router = Router();

// Feed hikayeleri (giriş yapmış kullanıcı gerekli)
router.get('/feed', authenticate, storyController.getFeedStories);

// Belirli bir kullanıcının hikayeleri
router.get('/user/:userId', optionalAuth, storyController.getUserStories);

// Yeni hikaye oluştur
router.post('/', authenticate, storyController.createStory);

// Hikayeyi görüntüle
router.post('/:storyId/view', authenticate, storyController.viewStory);

// Hikayeyi sil
router.delete('/:storyId', authenticate, storyController.deleteStory);

export default router;
