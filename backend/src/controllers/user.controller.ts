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
      const currentUserId = (req as any).user?.userId;
      const profile = await userService.getUserProfile(req.params.id, currentUserId);
      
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
      const data = updateProfileSchema.parse(req.body);
      const user = await userService.updateProfile(userId, data);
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
      const result = await userService.followUser(followerId, req.params.id);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  },
  
  async unfollowUser(req: Request, res: Response) {
    try {
      const followerId = (req as any).user.userId;
      const result = await userService.unfollowUser(followerId, req.params.id);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  },
};
