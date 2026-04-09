import { Router, Request, Response } from 'express';
import { uploadMedia as uploadMulter } from '../middleware/upload.middleware';
import { uploadMedia } from '../services/media.service';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// POST /api/v1/upload/media
// Tek bir medya dosyası yükler (resim veya video)
router.post('/media', authenticate, (req: Request, res: Response) => {
  uploadMulter(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        error: err.message || 'Dosya yükleme hatası',
      });
    }
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Dosya yüklenmedi',
      });
    }
    
    try {
      const userId = (req as any).user.userId;
      const result = await uploadMedia(req.file, `posts/${userId}`);
      
      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error('[UPLOAD ERROR]', error);
      res.status(500).json({
        success: false,
        error: 'Yükleme sırasında bir hata oluştu',
      });
    }
  });
});

export default router;
