import { Request, Response } from 'express';
import { userService } from '../services/user.service';
import { z } from 'zod';

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional().nullable(),
  avatarUrl: z.string().url().optional(),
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
      const { displayName, bio, avatarUrl } = req.body;
      
      const user = await userService.updateProfile(userId, {
        displayName,
        bio: bio || undefined,
        avatarUrl,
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
};
