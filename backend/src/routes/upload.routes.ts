import { Router } from 'express'
import multer from 'multer'
import { authenticate } from '../middleware/auth.middleware'
import {
  presign,
  confirm,
  uploadAvatar,
  uploadPhoto,
  initiateVideoUpload,
  confirmVideoUpload,
  attachVideoToPost,
  deleteVideoUpload,
} from '../controllers/upload.controller'
import { AppError } from '../utils/app-error'
import { env } from '../config/env'

const router = Router()

// ─── Multer: avatar (5MB) ─────────────────────────────────────────────────────

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (env.upload.allowedPhotoTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new AppError('Geçersiz dosya formatı. jpeg, png veya webp gönderin.', 400))
    }
  },
})

// ─── Multer: post photo (10MB) ────────────────────────────────────────────────

const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (env.upload.allowedPhotoTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new AppError('Geçersiz dosya formatı. jpeg, png veya webp gönderin.', 400))
    }
  },
})

// ─── Routes ───────────────────────────────────────────────────────────────────

// POST /api/v1/upload/presign  (genel — foto/video/avatar)
router.post('/presign', authenticate, presign)

// POST /api/v1/upload/confirm  (genel onay)
router.post('/confirm', authenticate, confirm)

// POST /api/v1/upload/avatar
router.post('/avatar', authenticate, avatarUpload.single('avatar'), uploadAvatar)

// POST /api/v1/upload/photo  (gönderi + hikaye fotoğrafları)
router.post('/photo', authenticate, photoUpload.single('photo'), uploadPhoto)

// ── Video Upload Akışı (3 adım) ───────────────────────────────────────────────

// Adım 1: Presigned URL al ve VideoUpload kaydı oluştur
// POST /api/v1/upload/video/initiate
// Body: { mimeType, fileSizeBytes }
router.post('/video/initiate', authenticate, initiateVideoUpload)

// Adım 2: S3 yüklemesi tamamlandı, metadata kaydet
// POST /api/v1/upload/video/confirm
// Body: { uploadJobId, durationSeconds?, width?, height?, audioEnabled }
router.post('/video/confirm', authenticate, confirmVideoUpload)

// Adım 3: Onaylanan videoyu post'a bağla
// POST /api/v1/upload/video/attach
// Body: { uploadJobId, postId }
router.post('/video/attach', authenticate, attachVideoToPost)

// İptal: S3 dosyasını ve kaydı sil
// DELETE /api/v1/upload/video/:uploadJobId
router.delete('/video/:uploadJobId', authenticate, deleteVideoUpload)

export default router
