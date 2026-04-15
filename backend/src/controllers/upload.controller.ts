import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import prisma from '../config/database'
import {
  generatePresignedUploadUrl,
  confirmUpload,
  uploadAvatarToS3,
} from '../services/media.service'
import { AppError } from '../utils/app-error'
import { env } from '../config/env'

// ─── Validation Schemas ───────────────────────────────────────────────────────

const allAllowed = [
  ...env.upload.allowedPhotoTypes,
  ...env.upload.allowedVideoTypes,
]

export const PresignSchema = z.object({
  fileType: z.enum(['photo', 'video', 'avatar']),
  mimeType: z.string().refine((v) => allAllowed.includes(v), {
    message: 'Desteklenmeyen dosya türü',
  }),
  fileSizeBytes: z.number().int().positive('Dosya boyutu pozitif olmalıdır'),
})

export const ConfirmSchema = z.object({
  fileKey: z.string().min(1, 'fileKey gereklidir'),
  postId: z.string().optional(),
})

// ─── POST /upload/presign ─────────────────────────────────────────────────────

export async function presign(req: Request, res: Response, next: NextFunction) {
  try {
    const body = PresignSchema.parse(req.body)
    const userId = req.user!.id

    const result = await generatePresignedUploadUrl({
      userId,
      fileType: body.fileType,
      mimeType: body.mimeType,
      fileSizeBytes: body.fileSizeBytes,
    })

    res.json({ success: true, data: result })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: err.issues[0].message })
    }
    next(err)
  }
}

// ─── POST /upload/confirm ─────────────────────────────────────────────────────

export async function confirm(req: Request, res: Response, next: NextFunction) {
  try {
    const { fileKey, postId } = ConfirmSchema.parse(req.body)

    const { exists, sizeBytes } = await confirmUpload(fileKey)

    if (!exists) {
      throw new AppError('Dosya S3\'te bulunamadı', 404, 'FILE_NOT_FOUND')
    }

    const publicUrl = `${env.aws.bucketUrl}/${fileKey}`

    // Optionally attach media URL to a post
    if (postId) {
      await prisma.post.update({
        where: { id: postId },
        data: { mediaUrls: [publicUrl] },
      })
    }

    res.json({ success: true, data: { confirmed: true, publicUrl, sizeBytes } })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: err.issues[0].message })
    }
    next(err)
  }
}

// ─── POST /upload/avatar ──────────────────────────────────────────────────────

export async function uploadAvatar(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError('Dosya yüklenmedi', 400, 'NO_FILE')
    }

    const userId = req.user!.id
    const avatarUrl = await uploadAvatarToS3(userId, req.file.buffer)

    await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
    })

    res.json({ success: true, data: { avatarUrl } })
  } catch (err) {
    next(err)
  }
}
