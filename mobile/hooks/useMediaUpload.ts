import { useState, useCallback } from 'react'
import * as ImagePicker from 'expo-image-picker'
import * as ImageManipulator from 'expo-image-manipulator'
import axios from 'axios'
import apiClient from '../services/api'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MediaFile {
  uri: string
  mimeType: string
  fileSize: number
  width?: number
  height?: number
  duration?: number   // video only, seconds
}

export interface UploadProgress {
  loaded: number
  total: number
  percentage: number
}

export interface UploadResult {
  fileKey: string
  publicUrl: string
}

export interface UseMediaUploadReturn {
  pickImage: (forAvatar?: boolean) => Promise<void>
  pickVideo: () => Promise<void>
  uploadMedia: (fileType: 'photo' | 'video') => Promise<UploadResult | null>
  uploadAvatar: () => Promise<UploadResult | null>
  selectedMedia: MediaFile | null
  uploadProgress: UploadProgress | null
  isUploading: boolean
  error: string | null
  reset: () => void
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PHOTO_MAX_BYTES = 10 * 1024 * 1024   // 10 MB
const VIDEO_MAX_BYTES = 100 * 1024 * 1024  // 100 MB
const AVATAR_MAX_BYTES = 5 * 1024 * 1024   // 5 MB

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useMediaUpload(): UseMediaUploadReturn {
  const [selectedMedia, setSelectedMedia] = useState<MediaFile | null>(null)
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reset = useCallback(() => {
    setSelectedMedia(null)
    setUploadProgress(null)
    setIsUploading(false)
    setError(null)
  }, [])

  // ─── pickImage ─────────────────────────────────────────────────────────────

  const pickImage = useCallback(async (forAvatar = false) => {
    setError(null)

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      setError('Galeri erişim izni reddedildi')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: forAvatar ? [1, 1] : [4, 3],
      quality: 0.9,
    })

    if (result.canceled || !result.assets[0]) return

    const asset = result.assets[0]

    // Pre-process: resize to max 2000px, JPEG 0.85
    const manipulated = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ resize: { width: Math.min(asset.width ?? 2000, 2000) } }],
      { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG }
    )

    const fileSize = asset.fileSize ?? manipulated.width * manipulated.height * 3 // rough estimate
    const maxBytes = forAvatar ? AVATAR_MAX_BYTES : PHOTO_MAX_BYTES

    if (fileSize > maxBytes) {
      setError(`Fotoğraf boyutu ${maxBytes / (1024 * 1024)}MB limitini aşıyor`)
      return
    }

    setSelectedMedia({
      uri: manipulated.uri,
      mimeType: 'image/jpeg',
      fileSize,
      width: manipulated.width,
      height: manipulated.height,
    })
  }, [])

  // ─── pickVideo ─────────────────────────────────────────────────────────────

  const pickVideo = useCallback(async () => {
    setError(null)

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      setError('Galeri erişim izni reddedildi')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      videoMaxDuration: 120,
      quality: ImagePicker.UIImagePickerControllerQualityType.High,
    })

    if (result.canceled || !result.assets[0]) return

    const asset = result.assets[0]
    const fileSize = asset.fileSize ?? 0

    if (fileSize > VIDEO_MAX_BYTES) {
      setError('Video boyutu 100MB limitini aşıyor')
      return
    }

    setSelectedMedia({
      uri: asset.uri,
      mimeType: asset.mimeType ?? 'video/mp4',
      fileSize,
      width: asset.width,
      height: asset.height,
      duration: asset.duration ?? undefined,
    })
  }, [])

  // ─── uploadMedia (photo or video) ──────────────────────────────────────────

  const uploadMedia = useCallback(
    async (fileType: 'photo' | 'video'): Promise<UploadResult | null> => {
      if (!selectedMedia) { setError('Önce medya seçin'); return null }

      setIsUploading(true)
      setUploadProgress({ loaded: 0, total: selectedMedia.fileSize, percentage: 0 })
      setError(null)

      try {
        // Step 1: get presigned URL
        const { data: presignData } = await apiClient.post('/upload/presign', {
          fileType,
          mimeType: selectedMedia.mimeType,
          fileSizeBytes: selectedMedia.fileSize,
        })
        const { uploadUrl, fileKey, publicUrl } = presignData.data

        // Step 2: PUT directly to S3 with progress tracking
        const fileBlob = await fetch(selectedMedia.uri).then((r) => r.blob())
        await axios.put(uploadUrl, fileBlob, {
          headers: { 'Content-Type': selectedMedia.mimeType },
          onUploadProgress: (e) => {
            const total = e.total ?? selectedMedia.fileSize
            const percentage = Math.round((e.loaded * 100) / total)
            setUploadProgress({ loaded: e.loaded, total, percentage })
          },
        })

        // Step 3: confirm
        await apiClient.post('/upload/confirm', { fileKey })

        setUploadProgress({ loaded: selectedMedia.fileSize, total: selectedMedia.fileSize, percentage: 100 })
        return { fileKey, publicUrl }
      } catch (err: unknown) {
        const msg =
          err && typeof err === 'object' && 'response' in err
            ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
            : undefined
        setError(msg ?? 'Yükleme başarısız oldu')
        return null
      } finally {
        setIsUploading(false)
      }
    },
    [selectedMedia]
  )

  // ─── uploadAvatar (multipart → backend) ────────────────────────────────────

  const uploadAvatar = useCallback(async (): Promise<UploadResult | null> => {
    if (!selectedMedia) { setError('Önce fotoğraf seçin'); return null }

    setIsUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('avatar', {
        uri: selectedMedia.uri,
        name: 'avatar.jpg',
        type: selectedMedia.mimeType,
      } as unknown as Blob)

      const { data } = await apiClient.post('/upload/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          const total = e.total ?? selectedMedia.fileSize
          setUploadProgress({
            loaded: e.loaded,
            total,
            percentage: Math.round((e.loaded * 100) / total),
          })
        },
      })

      return { fileKey: '', publicUrl: data.data.avatarUrl }
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : undefined
      setError(msg ?? 'Avatar yükleme başarısız')
      return null
    } finally {
      setIsUploading(false)
    }
  }, [selectedMedia])

  return {
    pickImage,
    pickVideo,
    uploadMedia,
    uploadAvatar,
    selectedMedia,
    uploadProgress,
    isUploading,
    error,
    reset,
  }
}
