import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { v4 as uuid } from 'uuid'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import prisma from '../config/database'
import {
  generatePresignedUploadUrl,
  confirmUpload,
  uploadAvatarToS3,
} from '../services/media.service'
import { s3Client } from '../config/s3'
import { videoService } from '../services/video.service'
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

// ─── Validation: Video ────────────────────────────────────────────────────────

export const VideoInitiateSchema = z.object({
  mimeType: z.string().refine(
    (v) => ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-m4v'].includes(v),
    { message: 'Desteklenmeyen video formatı. mp4, mov veya avi gönderin.' }
  ),
  fileSizeBytes: z.number().int().positive('Dosya boyutu pozitif olmalıdır'),
})

export const VideoConfirmSchema = z.object({
  uploadJobId: z.string().min(1, 'uploadJobId gereklidir'),
  durationSeconds: z.number().positive().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  audioEnabled: z.boolean().default(true),
})

export const VideoAttachSchema = z.object({
  uploadJobId: z.string().min(1, 'uploadJobId gereklidir'),
  postId: z.string().min(1, 'postId gereklidir'),
})

// ─── POST /upload/video/initiate ─────────────────────────────────────────────
// Adım 1: Presigned URL al, VideoUpload kaydı oluştur

export async function initiateVideoUpload(req: Request, res: Response, next: NextFunction) {
  try {
    const body = VideoInitiateSchema.parse(req.body)
    const userId = req.user!.id

    const result = await videoService.initiateUpload({
      userId,
      mimeType: body.mimeType,
      fileSizeBytes: body.fileSizeBytes,
    })

    res.status(201).json({ success: true, data: result })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: err.issues[0].message })
    }
    next(err)
  }
}

// ─── POST /upload/video/confirm ───────────────────────────────────────────────
// Adım 2: S3 yüklemesi bitti, metadata kaydet

export async function confirmVideoUpload(req: Request, res: Response, next: NextFunction) {
  try {
    const body = VideoConfirmSchema.parse(req.body)
    const userId = req.user!.id

    const result = await videoService.confirmUpload({
      uploadJobId: body.uploadJobId,
      userId,
      durationSeconds: body.durationSeconds,
      width: body.width,
      height: body.height,
      audioEnabled: body.audioEnabled,
    })

    res.json({ success: true, data: result })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: err.issues[0].message })
    }
    next(err)
  }
}

// ─── POST /upload/video/attach ────────────────────────────────────────────────
// Adım 3: Onaylanan videoyu bir post'a bağla

export async function attachVideoToPost(req: Request, res: Response, next: NextFunction) {
  try {
    const body = VideoAttachSchema.parse(req.body)
    const userId = req.user!.id

    await videoService.attachToPost({
      uploadJobId: body.uploadJobId,
      postId: body.postId,
      userId,
    })

    res.json({ success: true, data: { attached: true } })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: err.issues[0].message })
    }
    next(err)
  }
}

// ─── DELETE /upload/video/:uploadJobId ───────────────────────────────────────
// İptal: S3 dosyasını ve kaydı sil

export async function deleteVideoUpload(req: Request, res: Response, next: NextFunction) {
  try {
    const uploadJobId = Array.isArray(req.params.uploadJobId)
      ? req.params.uploadJobId[0]
      : req.params.uploadJobId
    const userId = req.user!.id

    await videoService.deleteVideoUpload(uploadJobId, userId)

    res.json({ success: true, data: { deleted: true } })
  } catch (err) {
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

// ─── POST /upload/photo ───────────────────────────────────────────────────────
// Gönderi / hikaye fotoğrafı yükle — multipart/form-data, field: "photo"
// Dev (S3 yok): mock URL döner   |   Production: S3'e yükler

function isS3Configured(): boolean {
  return !!(env.aws.accessKeyId && env.aws.secretAccessKey && env.aws.bucketName)
}

export async function uploadPhoto(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError('Dosya yüklenmedi', 400, 'NO_FILE')
    }

    const userId = req.user!.id
    const ext = req.file.mimetype.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg'
    const fileKey = `uploads/photos/originals/${userId}/${uuid()}.${ext}`
    const bucketBase = env.aws.bucketUrl || 'http://localhost:9000/artbridge-dev'

    if (!isS3Configured()) {
      // Geliştirme modu: S3 yapılandırılmamış — mock URL döner
      const mockUrl = `${bucketBase}/${fileKey}`
      return res.json({ success: true, data: { url: mockUrl, thumbnailUrl: mockUrl } })
    }

    await s3Client.send(
      new PutObjectCommand({
        Bucket: env.aws.bucketName,
        Key: fileKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      })
    )

    const publicUrl = `${env.aws.bucketUrl}/${fileKey}`
    return res.json({ success: true, data: { url: publicUrl, thumbnailUrl: publicUrl } })
  } catch (err) {
    next(err)
  }
}
