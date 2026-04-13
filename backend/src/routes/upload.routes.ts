import { Router, Request, Response } from 'express';
import { uploadMedia as uploadMulter } from '../middleware/upload.middleware';
import { uploadMedia } from '../services/media.service';
import { authenticate } from '../middleware/auth.middleware';
import s3Service from '../services/s3.service';

const router = Router();

// ─── Cloudinary / Mock fallback upload (mevcut endpoint) ─────────────────────
// POST /api/v1/upload/media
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

// ─── AWS S3 Presigned URL flow ────────────────────────────────────────────────

/**
 * POST /api/v1/upload/presigned-url
 * Body: { contentType: string, fileSize: number, folder?: string }
 *
 * Mobil client bu endpoint'e dosya bilgilerini gönderir.
 * Yanıt olarak gelen presigned URL'ye direkt PUT isteği yaparak S3'e yükler.
 * Yükleme tamamlandıktan sonra /upload/confirm çağrılır.
 */
router.post('/presigned-url', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const { contentType, fileSize, folder = 'posts' } = req.body;

    if (!contentType || !fileSize) {
      return res.status(400).json({
        success: false,
        error: 'contentType ve fileSize zorunludur',
      });
    }

    if (typeof fileSize !== 'number' || fileSize <= 0) {
      return res.status(400).json({
        success: false,
        error: 'fileSize geçerli bir sayı olmalıdır',
      });
    }

    // Format ve boyut doğrulama
    const validation = s3Service.validateMediaType(contentType, fileSize);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.error,
      });
    }

    if (!s3Service.isS3Configured()) {
      // S3 yapılandırılmamışsa mock yanıt döndür
      const mockKey = `artbridge/${folder}/${userId}/mock_${Date.now()}.${validation.format}`;
      const mockPublicUrl =
        validation.mediaType === 'video'
          ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
          : `https://picsum.photos/seed/${Date.now()}/1080/1080`;

      return res.json({
        success: true,
        data: {
          uploadUrl: null, // Mock modunda direkt yükleme yok
          fileKey: mockKey,
          publicUrl: mockPublicUrl,
          thumbnailUrl:
            validation.mediaType === 'video'
              ? `https://picsum.photos/seed/${Date.now()}/400/400`
              : mockPublicUrl,
          mediaType: validation.mediaType,
          format: validation.format,
          expiresIn: 900,
          isMock: true,
        },
      });
    }

    const result = await s3Service.generatePresignedUploadUrl(
      userId,
      contentType,
      fileSize,
      folder
    );

    const thumbnailUrl = s3Service.getThumbnailUrl(result.fileKey, validation.mediaType!);

    res.json({
      success: true,
      data: {
        ...result,
        thumbnailUrl,
        mediaType: validation.mediaType,
        format: validation.format,
        isMock: false,
      },
    });
  } catch (error: any) {
    console.error('[PRESIGNED URL ERROR]', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Presigned URL oluşturulamadı',
    });
  }
});

/**
 * POST /api/v1/upload/confirm
 * Body: { fileKey: string, mediaType: 'image' | 'video', thumbnailUrl?: string }
 *
 * S3 yüklemesi tamamlandıktan sonra çağrılır.
 * Yüklenen dosyanın public URL'ini ve thumbnail URL'ini doğrular.
 * Bu endpoint, dosyanın başarıyla yüklendiğini backend'e bildirir.
 */
router.post('/confirm', authenticate, async (req: Request, res: Response) => {
  try {
    const { fileKey, mediaType, thumbnailUrl } = req.body;

    if (!fileKey || !mediaType) {
      return res.status(400).json({
        success: false,
        error: 'fileKey ve mediaType zorunludur',
      });
    }

    const bucket = process.env.AWS_S3_BUCKET;
    const region = process.env.AWS_REGION;

    let publicUrl: string;
    let resolvedThumbnail: string | undefined;

    if (bucket && region) {
      publicUrl = `https://${bucket}.s3.${region}.amazonaws.com/${fileKey}`;
      resolvedThumbnail =
        thumbnailUrl || s3Service.getThumbnailUrl(fileKey, mediaType);
    } else {
      // Mock mode
      publicUrl =
        mediaType === 'video'
          ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
          : `https://picsum.photos/seed/${Date.now()}/1080/1080`;
      resolvedThumbnail = `https://picsum.photos/seed/${Date.now()}/400/400`;
    }

    res.json({
      success: true,
      data: {
        fileKey,
        publicUrl,
        thumbnailUrl: resolvedThumbnail,
        mediaType,
      },
    });
  } catch (error: any) {
    console.error('[UPLOAD CONFIRM ERROR]', error);
    res.status(500).json({
      success: false,
      error: 'Yükleme doğrulaması başarısız',
    });
  }
});

export default router;
