import { Request, Response, NextFunction } from 'express';
import * as userService from '../services/user.service';
import * as postService from '../services/post.service';
import { sendResponse } from '../utils/response';

export const getMyProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const result = await userService.getUserProfile(userId, userId);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const result = await userService.updateProfile(userId, req.body);
    return sendResponse(res, 200, true, result, 'Profil güncellendi');
  } catch (error: any) {
    if (error.message.includes('kullanıcı adı zaten alınmış')) {
      return sendResponse(res, 400, false, null, error.message);
    }
    next(error);
  }
};

export const updateMyAvatar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Assuming upload middleware has already processed this and attached it to req.body.avatarUrl or similar
    // Actually, according to prompt, this might just receive an avatarUrl in body or handle file. 
    // Usually it calls media service, but since cloud upload is separate, maybe we just expect { avatarUrl }
    // But let's accept { avatarUrl } in body for simplicity.
    const userId = req.user!.userId;
    const { avatarUrl } = req.body;
    if (!avatarUrl) return sendResponse(res, 400, false, null, 'Avatar URL gerekli');

    const result = await userService.updateAvatar(userId, avatarUrl);
    return sendResponse(res, 200, true, result, 'Avatar güncellendi');
  } catch (error) {
    next(error);
  }
};

export const getUserProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const currentUserId = req.user?.userId;
    
    const result = await userService.getUserProfile(id, currentUserId);
    return sendResponse(res, 200, true, result);
  } catch (error: any) {
    if (error.message.includes('bulunamadı')) {
      return sendResponse(res, 404, false, null, error.message);
    }
    next(error);
  }
};

export const getUserPosts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    const currentUserId = req.user?.userId;
    
    const result = await postService.getUserPosts(id, cursor, limit, currentUserId);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const followUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    await userService.followUser(userId, id);
    return sendResponse(res, 200, true, null, 'Kullanıcı takip edildi');
  } catch (error: any) {
    if (error.message.includes('Kendinizi') || error.message.includes('zaten takip')) {
      return sendResponse(res, 400, false, null, error.message);
    }
    next(error);
  }
};

export const unfollowUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    await userService.unfollowUser(userId, id);
    return sendResponse(res, 200, true, null, 'Kullanıcı takipten çıkıldı');
  } catch (error: any) {
    if (error.message.includes('zaten takip etmiyorsunuz')) {
      return sendResponse(res, 400, false, null, error.message);
    }
    next(error);
  }
};

export const getFollowers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const result = await userService.getFollowers(id, cursor, limit);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const getFollowing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const result = await userService.getFollowing(id, cursor, limit);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const searchUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query.q as string;
    if (!query) return sendResponse(res, 400, false, null, 'Arama terimi gereklidir');
    
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const result = await userService.searchUsers(query, cursor, limit);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const getNotificationPreferences = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const result = await userService.getNotificationPreferences(userId);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const updateNotificationPreferences = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const preferences = req.body;
    const result = await userService.updateNotificationPreferences(userId, preferences);
    return sendResponse(res, 200, true, result, 'Bildirim tercihleri güncellendi');
  } catch (error) {
    next(error);
  }
};

export const deleteMyAccount = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    await userService.deleteAccount(userId);
    return sendResponse(res, 200, true, null, 'Hesap başarıyla silindi');
  } catch (error) {
    next(error);
  }
};
