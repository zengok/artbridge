import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { uploadSingleImage, uploadMultipleImages, uploadSingleVideo } from '../middleware/upload.middleware';
import { uploadImage, uploadVideo, deleteMedia, generateThumbnail } from '../services/media.service';
import { sendResponse } from '../utils/response';

import { uploadLimiter } from '../middleware/rateLimiter.middleware';

const router = Router();

const handleUploadResult = (result: any, type: 'image' | 'video') => {
  return {
    url: result.secure_url,
    publicId: result.public_id,
    format: result.format,
    width: result.width,
    height: result.height,
    bytes: result.bytes,
    thumbnailUrl: type === 'video' ? generateThumbnail(result.public_id) : undefined
  };
};

router.post('/image', authenticate, uploadLimiter, uploadSingleImage, async (req: Request, res: Response) => {
  try {
    if (!req.file) return sendResponse(res, 400, false, null, 'Dosya yüklenmedi');
    
    // artbridge/posts/{userId}/{timestamp}
    const userId = req.user?.userId || 'unknown';
    const folder = `artbridge/posts/${userId}/${Date.now()}`;
    
    const result = await uploadImage(req.file.buffer, folder);
    return sendResponse(res, 200, true, handleUploadResult(result, 'image'));
  } catch (err: any) {
    if (err.message) return sendResponse(res, 400, false, null, err.message);
    return sendResponse(res, 500, false, null, 'Yükleme sırasında hata oluştu');
  }
});

router.post('/images', authenticate, uploadLimiter, uploadMultipleImages, async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) return sendResponse(res, 400, false, null, 'Dosya yüklenmedi');

    const userId = req.user?.userId || 'unknown';
    const folder = `artbridge/posts/${userId}/${Date.now()}`;

    const uploadPromises = files.map(file => uploadImage(file.buffer, folder));
    const results = await Promise.all(uploadPromises);

    const formattedResults = results.map(result => handleUploadResult(result, 'image'));
    return sendResponse(res, 200, true, formattedResults);
  } catch (err: any) {
    if (err.message) return sendResponse(res, 400, false, null, err.message);
    return sendResponse(res, 500, false, null, 'Yükleme sırasında hata oluştu');
  }
});

router.post('/video', authenticate, uploadLimiter, uploadSingleVideo, async (req: Request, res: Response) => {
  try {
    if (!req.file) return sendResponse(res, 400, false, null, 'Dosya yüklenmedi');
    
    const userId = req.user?.userId || 'unknown';
    const folder = `artbridge/posts/${userId}/${Date.now()}`;
    
    const result = await uploadVideo(req.file.buffer, folder);
    return sendResponse(res, 200, true, handleUploadResult(result, 'video'));
  } catch (err: any) {
    if (err.message) return sendResponse(res, 400, false, null, err.message);
    return sendResponse(res, 500, false, null, 'Yükleme sırasında hata oluştu');
  }
});

router.delete('/:publicId', authenticate, async (req: Request, res: Response) => {
  try {
    const publicId = req.params.publicId as string;
    // For a real app, verify publicId belongs to the user...
    // Just delete for now
    await deleteMedia(publicId);
    return sendResponse(res, 200, true, null, 'Medya silindi');
  } catch (err: any) {
    return sendResponse(res, 500, false, null, 'Silme sırasında hata oluştu');
  }
});

export default router;
