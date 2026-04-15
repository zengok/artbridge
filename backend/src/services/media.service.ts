import {
  PutObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { v4 as uuid } from 'uuid'
import sharp from 'sharp'
import { s3Client } from '../config/s3'
import { env } from '../config/env'
import { AppError } from '../utils/app-error'
// Re-export for consumers
export { AppError }

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PresignedUrlRequest {
  userId: string
  fileType: 'photo' | 'video' | 'avatar'
  mimeType: string
  fileSizeBytes: number
}

export interface PresignedUrlResponse {
  uploadUrl: string
  fileKey: string
  publicUrl: string
  expiresIn: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mimeToExt(mimeType: string): string {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'video/mp4': 'mp4',
    'video/quicktime': 'mov',
    'video/x-m4v': 'm4v',
  }
  return map[mimeType] ?? 'bin'
}

function buildFileKey(fileType: 'photo' | 'video' | 'avatar', userId: string, mimeType: string): string {
  const id = uuid()
  const ext = mimeToExt(mimeType)
  if (fileType === 'avatar') return `uploads/avatars/${userId}/${id}.webp`
  if (fileType === 'video') return `uploads/videos/originals/${userId}/${id}.${ext}`
  return `uploads/photos/originals/${userId}/${id}.${ext}`
}

function isS3Configured(): boolean {
  return !!(env.aws.accessKeyId && env.aws.secretAccessKey && env.aws.bucketName)
}

// ─── Presigned Upload URL ─────────────────────────────────────────────────────

export async function generatePresignedUploadUrl(
  data: PresignedUrlRequest
): Promise<PresignedUrlResponse> {
  const { userId, fileType, mimeType, fileSizeBytes } = data

  // Validate mime type
  const allowed =
    fileType === 'video' ? env.upload.allowedVideoTypes : env.upload.allowedPhotoTypes
  if (!allowed.includes(mimeType)) {
    throw new AppError(`Geçersiz dosya formatı: ${mimeType}`, 400, 'INVALID_MIME_TYPE')
  }

  // Validate file size
  const maxBytes =
    fileType === 'video'
      ? env.upload.videoMaxSizeMB * 1024 * 1024
      : fileType === 'avatar'
        ? 5 * 1024 * 1024
        : env.upload.photoMaxSizeMB * 1024 * 1024

  if (fileSizeBytes > maxBytes) {
    const maxMB = maxBytes / (1024 * 1024)
    throw new AppError(`Dosya boyutu ${maxMB}MB limitini aşıyor`, 400, 'FILE_TOO_LARGE')
  }

  if (!isS3Configured()) {
    // Dev mode: return a mock response
    const fileKey = buildFileKey(fileType, userId, mimeType)
    return {
      uploadUrl: `http://localhost:9000/${env.aws.bucketName}/${fileKey}?mock=1`,
      fileKey,
      publicUrl: `${env.aws.bucketUrl || 'http://localhost:9000/artbridge-dev'}/${fileKey}`,
      expiresIn: env.upload.presignedUrlExpiry,
    }
  }

  const fileKey = buildFileKey(fileType, userId, mimeType)

  const command = new PutObjectCommand({
    Bucket: env.aws.bucketName,
    Key: fileKey,
    ContentType: mimeType,
  })

  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: env.upload.presignedUrlExpiry,
  })

  return {
    uploadUrl,
    fileKey,
    publicUrl: `${env.aws.bucketUrl}/${fileKey}`,
    expiresIn: env.upload.presignedUrlExpiry,
  }
}

// ─── Confirm Upload ───────────────────────────────────────────────────────────

export async function confirmUpload(
  fileKey: string
): Promise<{ exists: boolean; sizeBytes: number }> {
  if (!isS3Configured()) {
    // Dev mock: always return confirmed
    return { exists: true, sizeBytes: 0 }
  }

  try {
    const command = new HeadObjectCommand({
      Bucket: env.aws.bucketName,
      Key: fileKey,
    })
    const response = await s3Client.send(command)
    return { exists: true, sizeBytes: response.ContentLength ?? 0 }
  } catch (err: unknown) {
    const awsErr = err as { name?: string; $metadata?: { httpStatusCode?: number } }
    if (
      awsErr.name === 'NotFound' ||
      awsErr.$metadata?.httpStatusCode === 404
    ) {
      throw new AppError('Dosya S3\'te bulunamadı. Önce yükleme yapın.', 404, 'FILE_NOT_FOUND')
    }
    if (awsErr.$metadata?.httpStatusCode === 403) {
      throw new AppError('S3 erişim reddedildi', 403, 'S3_ACCESS_DENIED')
    }
    throw new AppError('S3 doğrulama hatası', 500, 'S3_ERROR')
  }
}

// ─── Delete ───────────────────────────────────────────────────────────────────

export async function deleteFile(fileKey: string): Promise<void> {
  if (!isS3Configured()) return

  try {
    await s3Client.send(
      new DeleteObjectCommand({ Bucket: env.aws.bucketName, Key: fileKey })
    )
  } catch {
    // Best-effort delete — don't throw if file already gone
  }
}

export async function deleteFiles(fileKeys: string[]): Promise<void> {
  if (!isS3Configured() || fileKeys.length === 0) return

  const chunks: string[][] = []
  for (let i = 0; i < fileKeys.length; i += 1000) {
    chunks.push(fileKeys.slice(i, i + 1000))
  }

  for (const chunk of chunks) {
    await s3Client.send(
      new DeleteObjectsCommand({
        Bucket: env.aws.bucketName,
        Delete: {
          Objects: chunk.map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    )
  }
}

// ─── Avatar Processing ────────────────────────────────────────────────────────

export async function processAvatar(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer)
    .resize(400, 400, { fit: 'cover', position: 'center' })
    .webp({ quality: 85 })
    .toBuffer()
}

export async function uploadAvatarToS3(
  userId: string,
  buffer: Buffer
): Promise<string> {
  const processed = await processAvatar(buffer)
  const fileKey = `uploads/avatars/${userId}/${uuid()}.webp`

  if (!isS3Configured()) {
    return `${env.aws.bucketUrl || 'http://localhost:9000/artbridge-dev'}/${fileKey}`
  }

  await s3Client.send(
    new PutObjectCommand({
      Bucket: env.aws.bucketName,
      Key: fileKey,
      Body: processed,
      ContentType: 'image/webp',
    })
  )

  return `${env.aws.bucketUrl}/${fileKey}`
}

// ─── Named export object (backward compat) ───────────────────────────────────

export const mediaService = {
  generatePresignedUploadUrl,
  confirmUpload,
  deleteFile,
  deleteFiles,
  processAvatar,
  uploadAvatarToS3,
}

export default mediaService
