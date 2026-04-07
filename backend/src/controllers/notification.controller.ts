import { Request, Response, NextFunction } from 'express';
import { notificationService } from '../services/notification.service';
import { sendResponse } from '../utils/response';

export const getNotifications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const result = await notificationService.getUserNotifications(userId, cursor, limit);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const count = await notificationService.getUnreadCount(userId);
    return sendResponse(res, 200, true, { count });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const id = req.params.id as string;
    await notificationService.markAsRead(userId, id);
    return sendResponse(res, 200, true, null, 'Bildirim okundu');
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    await notificationService.markAllAsRead(userId);
    return sendResponse(res, 200, true, null, 'Tüm bildirimler okundu');
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const id = req.params.id as string;
    await notificationService.deleteNotification(userId, id);
    return sendResponse(res, 200, true, null, 'Bildirim silindi');
  } catch (error) {
    next(error);
  }
};
