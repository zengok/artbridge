import api from './api'
import * as FileSystem from 'expo-file-system'

export interface VideoUploadJob {
  uploadJobId: string
  uploadUrl: string
  fileKey: string
  publicUrl: string
  expiresIn: number
}

export interface VideoConfirmResult {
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

export interface CreateVideoPostData {
  uploadJobId: string
  title: string
  description?: string
  category: string
  thumbnailUrl?: string
  contentType?: 'POST' | 'REEL'
}

// ─── Step 1: Presigned URL al ─────────────────────────────────────────────────
export async function initiateVideoUpload(
  mimeType: string,
  fileSizeBytes: number
): Promise<VideoUploadJob> {
  const response = await api.post('/upload/video/initiate', {
    mimeType,
    fileSizeBytes,
  })
  return response.data.data
}

// ─── Step 2: S3'e direkt PUT yükle ───────────────────────────────────────────
export async function uploadVideoToS3(
  uploadUrl: string,
  fileUri: string,
  mimeType: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  // React Native fetch ile binary PUT — FileSystem enum sorunlarını atlar
  // Dev mock: S3 yapılandırılmamış, yüklemeyi atla
  if (uploadUrl.includes('mock=1') || uploadUrl.includes('localhost:9000')) {
    onProgress?.(97)
    return
  }

  onProgress?.(5)

  const response = await fetch(fileUri)
  const blob = await response.blob()

  onProgress?.(15)

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round(15 + (event.loaded / event.total) * 82)
        onProgress(percent)
      }
    }

    xhr.onload = () => {
      if (xhr.status === 200 || xhr.status === 204) {
        onProgress?.(97)
        resolve()
      } else {
        reject(new Error(`S3 yükleme başarısız: HTTP ${xhr.status}`))
      }
    }

    xhr.onerror = () => reject(new Error('Ağ hatası: S3 bağlantısı kurulamadı'))
    xhr.ontimeout = () => reject(new Error('S3 yükleme zaman aşımı'))

    xhr.open('PUT', uploadUrl)
    xhr.setRequestHeader('Content-Type', mimeType)
    xhr.timeout = 5 * 60 * 1000 // 5 dakika
    xhr.send(blob)
  })
}

// ─── Step 3: Metadata kaydet + onayla ────────────────────────────────────────
export async function confirmVideoUpload(
  uploadJobId: string,
  metadata: {
    durationSeconds?: number
    width?: number
    height?: number
    audioEnabled: boolean
  }
): Promise<VideoConfirmResult> {
  const response = await api.post('/upload/video/confirm', {
    uploadJobId,
    ...metadata,
  })
  return response.data.data
}

// ─── Step 4: Video post oluştur ───────────────────────────────────────────────
export async function createVideoPost(data: CreateVideoPostData) {
  const response = await api.post('/posts/video', data)
  return response.data.data.post
}

// ─── Yüklemeyi iptal et ───────────────────────────────────────────────────────
export async function cancelVideoUpload(uploadJobId: string): Promise<void> {
  await api.delete(`/upload/video/${uploadJobId}`).catch(() => {})
}

// ─── Dosya boyutunu al (bytes) ────────────────────────────────────────────────
export async function getFileSizeBytes(fileUri: string): Promise<number> {
  try {
    const info = await FileSystem.getInfoAsync(fileUri, { size: true })
    if (!info.exists) return 0
    return (info as FileSystem.FileInfo & { size?: number }).size ?? 0
  } catch {
    return 0
  }
}

// ─── MIME türünü URI'den çıkar ────────────────────────────────────────────────
export function getMimeTypeFromUri(uri: string): string {
  const ext = uri.split('.').pop()?.toLowerCase() ?? 'mp4'
  const map: Record<string, string> = {
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    m4v: 'video/x-m4v',
  }
  return map[ext] ?? 'video/mp4'
}

export default {
  initiateVideoUpload,
  uploadVideoToS3,
  confirmVideoUpload,
  createVideoPost,
  cancelVideoUpload,
  getFileSizeBytes,
  getMimeTypeFromUri,
}
