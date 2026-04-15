import { Router } from 'express'
import multer from 'multer'
import { authenticate } from '../middleware/auth.middleware'
import { presign, confirm, uploadAvatar } from '../controllers/upload.controller'
import { AppError } from '../utils/app-error'
import { env } from '../config/env'

const router = Router()

// ─── Multer: avatar only (memory, 5MB, image types) ──────────────────────────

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

// ─── Routes ───────────────────────────────────────────────────────────────────

// POST /api/v1/upload/presign
router.post('/presign', authenticate, presign)

// POST /api/v1/upload/confirm
router.post('/confirm', authenticate, confirm)

// POST /api/v1/upload/avatar
router.post('/avatar', authenticate, avatarUpload.single('avatar'), uploadAvatar)

export default router
