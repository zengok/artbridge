import { Request, Response } from 'express';
import { storyService } from '../services/story.service';
import logger from '../utils/logger';

const ps = (v: string | string[]): string => (Array.isArray(v) ? v[0] : v);

export const storyController = {
  // POST /api/v1/stories
  async createStory(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const { mediaUrl, mediaType, caption } = req.body;

      if (!mediaUrl) {
        return res.status(400).json({ success: false, error: 'mediaUrl zorunludur' });
      }

      const story = await storyService.createStory({ userId, mediaUrl, mediaType, caption });
      res.status(201).json({ success: true, data: { story } });
    } catch (error: any) {
      logger.error('[CREATE STORY ERROR]', error);
      res.status(500).json({ success: false, error: 'Hikaye oluşturulamadı' });
    }
  },

  // GET /api/v1/stories/feed
  async getFeedStories(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const stories = await storyService.getFeedStories(userId);
      res.json({ success: true, data: stories });
    } catch (error) {
      logger.error('[GET FEED STORIES ERROR]', error);
      res.status(500).json({ success: false, error: 'Hikayeler yüklenemedi' });
    }
  },

  // GET /api/v1/stories/user/:userId
  async getUserStories(req: Request, res: Response) {
    try {
      const currentUserId = (req as any).user?.userId;
      const targetUserId = ps(req.params.userId);
      const stories = await storyService.getUserStories(targetUserId, currentUserId);
      res.json({ success: true, data: stories });
    } catch (error) {
      logger.error('[GET USER STORIES ERROR]', error);
      res.status(500).json({ success: false, error: 'Hikayeler yüklenemedi' });
    }
  },

  // POST /api/v1/stories/:storyId/view
  async viewStory(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const storyId = ps(req.params.storyId);
      const result = await storyService.viewStory(storyId, userId);
      res.json({ success: true, data: result });
    } catch (error: any) {
      logger.error('[VIEW STORY ERROR]', error);
      res.status(400).json({ success: false, error: error.message || 'Görüntüleme hatası' });
    }
  },

  // DELETE /api/v1/stories/:storyId
  async deleteStory(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const storyId = ps(req.params.storyId);
      await storyService.deleteStory(storyId, userId);
      res.json({ success: true, message: 'Hikaye silindi' });
    } catch (error: any) {
      logger.error('[DELETE STORY ERROR]', error);
      res.status(400).json({ success: false, error: error.message || 'Hikaye silinemedi' });
    }
  },
};
