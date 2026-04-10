import { Router, Request, Response } from 'express';
import { notificationService } from '../services/notification.service';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const cursor = req.query.cursor as string | undefined;
    const result = await notificationService.getUserNotifications(userId, cursor);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Bildirimler yüklenemedi' });
  }
});

router.get('/unread-count', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const count = await notificationService.getUnreadCount(userId);
    res.json({ success: true, data: { count } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Hata' });
  }
});

router.put('/read-all', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    await notificationService.markAllAsRead(userId);
    res.json({ success: true, message: 'Tüm bildirimler okundu' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Hata' });
  }
});

export default router;
