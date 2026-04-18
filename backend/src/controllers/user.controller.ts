import { Request, Response } from 'express';
import { userService } from '../services/user.service';
import { z } from 'zod';
import logger from '../utils/logger';

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional().nullable(),
  avatarUrl: z.string().url().optional(),
  artCategories: z.array(z.string()).optional(),
});

export const userController = {
  async getMyProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const profile = await userService.getUserProfile(userId, userId);
      res.json({ success: true, data: { user: profile } });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Profil yüklenemedi' });
    }
  },
  
  async getUserProfile(req: Request, res: Response) {
    try {
      const userId = req.params.id as string;
      const currentUserId = (req as any).user?.userId;
      const profile = await userService.getUserProfile(userId, currentUserId);
      
      if (!profile) {
        return res.status(404).json({ success: false, error: 'Kullanıcı bulunamadı' });
      }
      
      res.json({ success: true, data: { user: profile } });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Profil yüklenemedi' });
    }
  },
  
  async updateProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const { displayName, bio, avatarUrl, artCategories } = req.body;

      const user = await userService.updateProfile(userId, {
        displayName,
        bio: bio || undefined,
        avatarUrl,
        artCategories,
      });
      res.json({ success: true, data: { user } });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, error: error.errors[0].message });
      }
      res.status(500).json({ success: false, error: 'Profil güncellenemedi' });
    }
  },
  
  async followUser(req: Request, res: Response) {
    try {
      const followerId = (req as any).user.userId;
      const followingId = req.params.id as string;
      const result = await userService.followUser(followerId, followingId);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  },
  
  async unfollowUser(req: Request, res: Response) {
    try {
      const followerId = (req as any).user.userId;
      const followingId = req.params.id as string;
      const result = await userService.unfollowUser(followerId, followingId);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  },

  // GET /api/v1/users/me/notification-preferences
  async getNotificationPreferences(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const user = await userService.getUserRaw(userId);
      res.json({ success: true, data: user?.notificationPreferences ?? {} });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Bildirim tercihleri yüklenemedi' });
    }
  },

  // PUT /api/v1/users/me/notification-preferences
  async updateNotificationPreferences(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const prefs = req.body;
      const updated = await userService.updateNotificationPreferences(userId, prefs);
      res.json({ success: true, data: updated });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Bildirim tercihleri kaydedilemedi' });
    }
  },

  // GET /api/v1/users/me/privacy-settings
  async getPrivacySettings(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const user = await userService.getUserRaw(userId);
      res.json({ success: true, data: user?.privacySettings ?? {} });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Gizlilik ayarları yüklenemedi' });
    }
  },

  // PUT /api/v1/users/me/privacy-settings
  async updatePrivacySettings(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const settings = req.body;
      const updated = await userService.updatePrivacySettings(userId, settings);
      res.json({ success: true, data: updated });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Gizlilik ayarları kaydedilemedi' });
    }
  },

  // GET /api/v1/users/search?q=...
  async searchUsers(req: Request, res: Response) {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      if (q.trim().length < 2) {
        return res.status(400).json({ success: false, error: 'En az 2 karakter giriniz' });
      }
      const currentUserId = (req as any).user?.userId;
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
      const limit = parseInt(typeof req.query.limit === 'string' ? req.query.limit : '20') || 20;

      const result = await userService.searchUsers(q.trim(), currentUserId, cursor, limit);
      res.json({ success: true, data: result });
    } catch (error) {
      logger.error('[SEARCH USERS ERROR]', error);
      res.status(500).json({ success: false, error: 'Arama hatası' });
    }
  },
};
