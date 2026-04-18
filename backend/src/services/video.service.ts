import prisma from '../config/database'
import { VideoStatus } from '@prisma/client'
import { AppError } from '../utils/app-error'
import { generatePresignedUploadUrl, confirmUpload, deleteFile } from './media.service'
import { env } from '../config/env'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface InitiateVideoUploadInput {
  userId: string
  mimeType: string
  fileSizeBytes: number
}

export interface InitiateVideoUploadResult {
  uploadJobId: string   // VideoUpload.id — istemci bu id'yi confirm'de gönderir
  uploadUrl: string     // S3 presigned PUT URL
  fileKey: string       // S3 anahtarı
  publicUrl: string     // yükleme sonrası erişim URL'i
  expiresIn: number     // saniye cinsinden geçerlilik
}

export interface ConfirmVideoUploadInput {
  uploadJobId: string
  userId: string
  // Mobil uygulama yükleme sonrası bu metadata'yı gönderir
  durationSeconds?: number
  width?: number
  height?: number
  audioEnabled: boolean  // kullanıcı ses açık/kapalı seçti mi
}

export interface ConfirmVideoUploadResult {
  uploadJobId: string
  fileKey: string
  publicUrl: string
  thumbnailUrl: string | null
  durationSeconds: number | null
  width: number | null
  height: number | null
  aspectRatio: string | null
  audioEnabled: boolean
}

export interface AttachVideoToPostInput {
  uploadJobId: string
  postId: string
  userId: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Genişlik ve yükseklikten en/boy oranını hesapla (örn. "16:9", "9:16", "1:1").
 */
function calculateAspectRatio(width: number, height: number): string {
  if (width === height) return '1:1'
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
  const divisor = gcd(width, height)
  return `${width / divisor}:${height / divisor}`
}

/**
 * S3 video dosyasından thumbnail URL'ini türet.
 * Cloudinary yapılandırılmışsa otomatik thumbnail alınır,
 * yoksa null döner — mobil uygulama kendi ürettiği thumbnail'i gönderir.
 */
function deriveThumbnailUrl(fileKey: string): string | null {
  const cloudName = (env as any).cloudinary?.cloudName
    ?? process.env.CLOUDINARY_CLOUD_NAME
  if (!cloudName) return null

  // Cloudinary üzerinden video thumbnail URL'i
  // Örn: https://res.cloudinary.com/<cloud>/video/upload/so_0/<key>.jpg
  const keyWithoutExt = fileKey.replace(/\.[^/.]+$/, '')
  return `https://res.cloudinary.com/${cloudName}/video/upload/so_0/${keyWithoutExt}.jpg`
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const videoService = {

  /**
   * 1. ADIM: Yükleme başlat
   * Presigned URL üret ve VideoUpload kaydını PENDING olarak oluştur.
   * Mobil uygulama bu URL'e doğrudan PUT isteği atar.
   */
  async initiateUpload(input: InitiateVideoUploadInput): Promise<InitiateVideoUploadResult> {
    const { userId, mimeType, fileSizeBytes } = input

    const presigned = await generatePresignedUploadUrl({
      userId,
      fileType: 'video',
      mimeType,
      fileSizeBytes,
    })

    const job = await prisma.videoUpload.create({
      data: {
        userId,
        fileKey: presigned.fileKey,
        mimeType,
        fileSizeBytes: BigInt(fileSizeBytes),
        status: VideoStatus.PENDING,
      },
    })

    return {
      uploadJobId: job.id,
      uploadUrl: presigned.uploadUrl,
      fileKey: presigned.fileKey,
      publicUrl: presigned.publicUrl,
      expiresIn: presigned.expiresIn,
    }
  },

  /**
   * 2. ADIM: Yüklemeyi onayla
   * Mobil uygulama S3'e yüklemeyi bitirince bu endpoint'i çağırır.
   * Video metadata kaydedilir, thumbnail URL'i türetilir, durum READY olur.
   */
  async confirmUpload(input: ConfirmVideoUploadInput): Promise<ConfirmVideoUploadResult> {
    const { uploadJobId, userId, durationSeconds, width, height, audioEnabled } = input

    const job = await prisma.videoUpload.findUnique({ where: { id: uploadJobId } })
    if (!job) throw new AppError('Video yükleme kaydı bulunamadı', 404, 'UPLOAD_JOB_NOT_FOUND')
    if (job.userId !== userId) throw new AppError('Yetkisiz erişim', 403, 'FORBIDDEN')
    if (job.status === VideoStatus.READY) {
      // İkinci kez onay gelmesi durumunda mevcut veriyi dön
      const publicUrl = `${env.aws.bucketUrl || 'http://localhost:9000/artbridge-dev'}/${job.fileKey}`
      const thumbnailUrl = deriveThumbnailUrl(job.fileKey)
      return {
        uploadJobId: job.id,
        fileKey: job.fileKey,
        publicUrl,
        thumbnailUrl: job.thumbnailKey
          ? `${env.aws.bucketUrl || 'http://localhost:9000/artbridge-dev'}/${job.thumbnailKey}`
          : thumbnailUrl,
        durationSeconds: job.durationSeconds,
        width: job.width,
        height: job.height,
        aspectRatio: job.aspectRatio,
        audioEnabled: job.audioEnabled,
      }
    }

    // S3'te dosyanın gerçekten var olduğunu doğrula (mock modda her zaman geçer)
    const { exists } = await confirmUpload(job.fileKey)
    if (!exists) throw new AppError('Video S3\'te bulunamadı, önce yükleme yapın', 404, 'FILE_NOT_FOUND')

    // Aspect ratio hesapla
    const aspectRatio =
      width && height ? calculateAspectRatio(width, height) : null

    // Thumbnail URL türet
    const thumbnailUrl = deriveThumbnailUrl(job.fileKey)

    // VideoUpload kaydını güncelle
    const updated = await prisma.videoUpload.update({
      where: { id: uploadJobId },
      data: {
        status: VideoStatus.READY,
        durationSeconds: durationSeconds ?? null,
        width: width ?? null,
        height: height ?? null,
        aspectRatio,
        audioEnabled,
        uploadedAt: new Date(),
        processedAt: thumbnailUrl ? new Date() : null,
      },
    })

    const publicUrl = `${env.aws.bucketUrl || 'http://localhost:9000/artbridge-dev'}/${job.fileKey}`

    return {
      uploadJobId: updated.id,
      fileKey: updated.fileKey,
      publicUrl,
      thumbnailUrl,
      durationSeconds: updated.durationSeconds,
      width: updated.width,
      height: updated.height,
      aspectRatio: updated.aspectRatio,
      audioEnabled: updated.audioEnabled,
    }
  },

  /**
   * 3. ADIM: Video'yu bir post'a bağla
   * Post oluşturulduktan sonra VideoUpload.postId set edilir
   * ve Post üzerindeki video metadata alanları güncellenir.
   */
  async attachToPost(input: AttachVideoToPostInput): Promise<void> {
    const { uploadJobId, postId, userId } = input

    const job = await prisma.videoUpload.findUnique({ where: { id: uploadJobId } })
    if (!job) throw new AppError('Video yükleme kaydı bulunamadı', 404, 'UPLOAD_JOB_NOT_FOUND')
    if (job.userId !== userId) throw new AppError('Yetkisiz erişim', 403, 'FORBIDDEN')
    if (job.status !== VideoStatus.READY)
      throw new AppError('Video henüz hazır değil, önce yüklemeyi onaylayın', 400, 'VIDEO_NOT_READY')

    const publicUrl = `${env.aws.bucketUrl || 'http://localhost:9000/artbridge-dev'}/${job.fileKey}`
    const thumbnailUrl = deriveThumbnailUrl(job.fileKey)

    await prisma.$transaction([
      // VideoUpload kaydına postId ekle
      prisma.videoUpload.update({
        where: { id: uploadJobId },
        data: { postId },
      }),
      // Post'a video metadata yaz
      prisma.post.update({
        where: { id: postId },
        data: {
          mediaType: 'video',
          mediaUrls: [publicUrl],
          thumbnailUrl: thumbnailUrl ?? undefined,
          videoDuration: job.durationSeconds ?? undefined,
          videoWidth: job.width ?? undefined,
          videoHeight: job.height ?? undefined,
          videoAspectRatio: job.aspectRatio ?? undefined,
          audioEnabled: job.audioEnabled,
          videoFileKey: job.fileKey,
          processingStatus: 'READY',
        },
      }),
    ])
  },

  /**
   * Video yükleme kaydını ve S3 dosyasını sil.
   * Post silindiğinde veya kullanıcı iptal ettiğinde çağrılır.
   */
  async deleteVideoUpload(uploadJobId: string, userId: string): Promise<void> {
    const job = await prisma.videoUpload.findUnique({ where: { id: uploadJobId } })
    if (!job) return
    if (job.userId !== userId) throw new AppError('Yetkisiz erişim', 403, 'FORBIDDEN')

    // S3'ten sil (best-effort)
    await deleteFile(job.fileKey)
    if (job.thumbnailKey) await deleteFile(job.thumbnailKey)

    await prisma.videoUpload.delete({ where: { id: uploadJobId } })
  },

  /**
   * Kullanıcının bekleyen (PENDING veya FAILED) video yükleme kayıtlarını temizle.
   * Periyodik cron ile çağrılabilir.
   */
  async cleanupStalePendingUploads(olderThanHours = 24): Promise<number> {
    const cutoff = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)

    const stale = await prisma.videoUpload.findMany({
      where: {
        status: { in: [VideoStatus.PENDING, VideoStatus.FAILED] },
        createdAt: { lt: cutoff },
        postId: null,
      },
      select: { id: true, fileKey: true, thumbnailKey: true },
    })

    for (const job of stale) {
      await deleteFile(job.fileKey)
      if (job.thumbnailKey) await deleteFile(job.thumbnailKey)
    }

    const { count } = await prisma.videoUpload.deleteMany({
      where: { id: { in: stale.map((j) => j.id) } },
    })

    return count
  },

  /**
   * Kullanıcının tüm video yüklemelerini listele (admin/debug için).
   */
  async getUserVideoUploads(userId: string) {
    return prisma.videoUpload.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fileKey: true,
        mimeType: true,
        fileSizeBytes: true,
        durationSeconds: true,
        width: true,
        height: true,
        aspectRatio: true,
        audioEnabled: true,
        status: true,
        uploadedAt: true,
        createdAt: true,
        postId: true,
      },
    })
  },
}

export default videoService
