import { Router } from 'express';
import { deviceTokenService } from '../services/deviceToken.service';
import { authenticate } from '../middleware/auth.middleware';
import { Request, Response, NextFunction } from 'express';

const router = Router();

router.use(authenticate);

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, platform, deviceName } = req.body;
    if (!token || !platform) {
      return res.status(400).json({ success: false, message: 'Token and platform are required' });
    }
    
    await deviceTokenService.registerToken((req.user as any).userId || (req.user as any).id, token, platform, deviceName);
    res.status(200).json({ success: true, message: 'Token registered successfully' });
  } catch (error) {
    next(error);
  }
});

router.delete('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Token is required' });
    }

    await deviceTokenService.removeToken((req.user as any).userId || (req.user as any).id, token);
    res.status(200).json({ success: true, message: 'Token removed successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
