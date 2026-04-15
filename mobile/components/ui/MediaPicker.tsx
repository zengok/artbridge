import React from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import { Image } from 'expo-image'
import { useMediaUpload, MediaFile } from '../../hooks/useMediaUpload'
import UploadProgress from './UploadProgress'
import { colors } from '../../constants/colors'
import { spacing } from '../../constants/spacing'

const PHOTO_MAX_MB = 10
const VIDEO_MAX_MB = 100

interface MediaPickerProps {
  onUploadComplete?: (publicUrl: string, fileKey: string) => void
  onError?: (message: string) => void
}

function FileSizeWarning({ media }: { media: MediaFile }) {
  const mb = media.fileSize / (1024 * 1024)
  const limit = media.mimeType.startsWith('video/') ? VIDEO_MAX_MB : PHOTO_MAX_MB
  if (mb > limit * 0.9) {
    return (
      <Text style={styles.sizeWarning}>
        ⚠ Dosya boyutu sınıra yakın ({mb.toFixed(1)} / {limit} MB)
      </Text>
    )
  }
  return null
}

export default function MediaPicker({ onUploadComplete, onError }: MediaPickerProps) {
  const {
    pickImage,
    pickVideo,
    uploadMedia,
    selectedMedia,
    uploadProgress,
    isUploading,
    error,
    reset,
  } = useMediaUpload()

  const handleUpload = async () => {
    if (!selectedMedia) return
    const fileType = selectedMedia.mimeType.startsWith('video/') ? 'video' : 'photo'
    const result = await uploadMedia(fileType)
    if (result) {
      onUploadComplete?.(result.publicUrl, result.fileKey)
    } else if (error) {
      onError?.(error)
    }
  }

  const isVideo = selectedMedia?.mimeType.startsWith('video/')

  return (
    <View style={styles.container}>
      {/* Media preview */}
      {selectedMedia ? (
        <View style={styles.previewWrapper}>
          {isVideo ? (
            <View style={styles.videoPlaceholder}>
              <Text style={styles.videoIcon}>🎬</Text>
              <Text style={styles.videoLabel} numberOfLines={1}>
                {(selectedMedia.fileSize / (1024 * 1024)).toFixed(1)} MB · video
              </Text>
            </View>
          ) : (
            <Image source={{ uri: selectedMedia.uri }} style={styles.previewImage} />
          )}

          {/* Remove button */}
          <TouchableOpacity
            style={styles.removeBtn}
            onPress={reset}
            accessibilityLabel="Seçimi kaldır"
          >
            <Text style={styles.removeBtnText}>✕</Text>
          </TouchableOpacity>

          <FileSizeWarning media={selectedMedia} />

          {/* Upload button */}
          <TouchableOpacity
            style={[styles.uploadBtn, isUploading && styles.uploadBtnDisabled]}
            onPress={handleUpload}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.uploadBtnText}>
                {isVideo ? '📹 Videoyu Yükle' : '📷 Fotoğrafı Yükle'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        /* Picker buttons */
        <View style={styles.pickerRow}>
          <TouchableOpacity
            style={styles.pickerBtn}
            onPress={() => pickImage(false)}
            accessibilityLabel="Fotoğraf seç"
          >
            <Text style={styles.pickerIcon}>🖼️</Text>
            <Text style={styles.pickerLabel}>Fotoğraf Seç</Text>
            <Text style={styles.pickerSub}>max {PHOTO_MAX_MB} MB</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pickerBtn}
            onPress={pickVideo}
            accessibilityLabel="Video seç"
          >
            <Text style={styles.pickerIcon}>🎬</Text>
            <Text style={styles.pickerLabel}>Video Seç</Text>
            <Text style={styles.pickerSub}>max {VIDEO_MAX_MB} MB · 2 dk</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Inline error */}
      {error && <Text style={styles.error}>{error}</Text>}

      {/* Upload progress modal */}
      <UploadProgress
        isVisible={isUploading}
        progress={uploadProgress?.percentage ?? 0}
        label={isVideo ? 'Video yükleniyor...' : 'Fotoğraf yükleniyor...'}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },

  /* Preview */
  previewWrapper: { gap: spacing.sm, position: 'relative' },
  previewImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  videoPlaceholder: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 12,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  videoIcon: { fontSize: 48 },
  videoLabel: { color: '#fff', fontSize: 13 },
  removeBtn: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  sizeWarning: { fontSize: 12, color: colors.warning, textAlign: 'center' },
  uploadBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  uploadBtnDisabled: { opacity: 0.6 },
  uploadBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  /* Picker */
  pickerRow: { flexDirection: 'row', gap: spacing.md },
  pickerBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface ?? '#fafafa',
  },
  pickerIcon: { fontSize: 32 },
  pickerLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  pickerSub: { fontSize: 11, color: colors.textMuted },

  /* Error */
  error: { fontSize: 13, color: colors.error, textAlign: 'center' },
})
