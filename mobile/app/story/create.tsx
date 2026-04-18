/**
 * story/create.tsx — Yeni hikaye oluştur
 * - Galeriden resim/video seç
 * - Açıklama (caption) ekle
 * - Backend'e yükle
 */
import { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, StatusBar, Alert,
} from 'react-native'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { postService } from '../../services/post.service'
import { storyService } from '../../services/story.service'
import {
  initiateVideoUpload,
  uploadVideoToS3,
  confirmVideoUpload,
  getMimeTypeFromUri,
  getFileSizeBytes,
} from '../../services/video.service'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

export default function CreateStoryScreen() {
  const router = useRouter()
  const [mediaUri, setMediaUri] = useState<string | null>(null)
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image')
  const [mediaMeta, setMediaMeta] = useState<{
    duration?: number; width?: number; height?: number
  }>({})
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)

  const pickMedia = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Medya kütüphanesine erişim izni gerekiyor.')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'all',
      allowsEditing: true,
      aspect: [9, 16],
      quality: 0.85,
    })

    if (!result.canceled && result.assets.length > 0) {
      const asset = result.assets[0]
      setMediaUri(asset.uri)
      setMediaType(asset.type === 'video' ? 'video' : 'image')
      setMediaMeta({
        duration: asset.duration ?? undefined,
        width: asset.width ?? undefined,
        height: asset.height ?? undefined,
      })
    }
  }

  const handleShare = async () => {
    if (!mediaUri) return
    setUploading(true)

    try {
      let mediaUrl: string

      if (mediaType === 'video') {
        // Video: 3 adımlı yükleme akışı
        const mimeType = getMimeTypeFromUri(mediaUri)
        const fileSizeBytes = await getFileSizeBytes(mediaUri)
        const job = await initiateVideoUpload(mimeType, fileSizeBytes)
        await uploadVideoToS3(job.uploadUrl, mediaUri, mimeType)
        const confirmed = await confirmVideoUpload(job.uploadJobId, {
          durationSeconds: mediaMeta.duration,
          width: mediaMeta.width,
          height: mediaMeta.height,
          audioEnabled: true,
        })
        mediaUrl = confirmed.publicUrl
      } else {
        // Fotoğraf: doğrudan multipart yükleme
        const uploadResult = await postService.uploadMedia(mediaUri, 'image')
        if (!uploadResult?.url) throw new Error('Yükleme başarısız')
        mediaUrl = uploadResult.url
      }

      // Hikaye oluştur
      await storyService.createStory({
        mediaUrl,
        mediaType,
        caption: caption.trim() || undefined,
      })

      router.back()
    } catch (err) {
      if (__DEV__) console.error('[CREATE STORY]', err)
      Alert.alert('Hata', 'Hikaye paylaşılırken bir hata oluştu.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Yeni Hikaye</Text>
        <TouchableOpacity
          style={[styles.shareBtn, (!mediaUri || uploading) && styles.shareBtnDisabled]}
          onPress={handleShare}
          disabled={!mediaUri || uploading}
        >
          {uploading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.shareBtnText}>Paylaş</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Media preview / pick */}
      {mediaUri ? (
        <View style={styles.previewWrap}>
          <Image
            source={{ uri: mediaUri }}
            style={styles.preview}
            contentFit="cover"
          />
          <TouchableOpacity
            style={styles.changeMediaBtn}
            onPress={pickMedia}
          >
            <Ionicons name="images-outline" size={18} color="#fff" />
            <Text style={styles.changeMediaText}>Değiştir</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.pickBtn} onPress={pickMedia} activeOpacity={0.75}>
          <Ionicons name="images-outline" size={52} color={COLORS.textMuted} />
          <Text style={styles.pickTitle}>Medya Seç</Text>
          <Text style={styles.pickSubtitle}>Galerinizden fotoğraf veya video seçin</Text>
        </TouchableOpacity>
      )}

      {/* Caption */}
      {mediaUri && (
        <View style={styles.captionWrap}>
          <TextInput
            style={styles.captionInput}
            placeholder="Bir şeyler yaz... (isteğe bağlı)"
            placeholderTextColor={COLORS.textMuted}
            value={caption}
            onChangeText={setCaption}
            multiline
            maxLength={200}
          />
          <Text style={styles.captionCount}>{caption.length}/200</Text>
        </View>
      )}

      {/* 24 saat notu */}
      <View style={styles.noteRow}>
        <Ionicons name="time-outline" size={14} color={COLORS.textMuted} />
        <Text style={styles.noteText}>Hikayeler 24 saat sonra otomatik silinir</Text>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  backBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
  },
  title: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  shareBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    minWidth: 70,
    alignItems: 'center',
  },
  shareBtnDisabled: {
    backgroundColor: COLORS.border,
  },
  shareBtnText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: '#fff',
  },
  pickBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.md,
    marginHorizontal: SPACE.xl,
  },
  pickTitle: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  pickSubtitle: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  previewWrap: {
    flex: 1,
    position: 'relative',
    margin: SPACE.lg,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.bgCard,
  },
  preview: {
    flex: 1,
  },
  changeMediaBtn: {
    position: 'absolute',
    bottom: SPACE.md,
    right: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
  },
  changeMediaText: {
    fontSize: FONT.xs,
    color: '#fff',
    fontWeight: WEIGHT.semibold,
  },
  captionWrap: {
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.md,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACE.md,
    paddingTop: SPACE.sm,
    paddingBottom: SPACE.xs,
  },
  captionInput: {
    fontSize: FONT.sm,
    color: COLORS.textPrimary,
    minHeight: 60,
    maxHeight: 120,
  },
  captionCount: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    textAlign: 'right',
    marginTop: 2,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
    paddingVertical: SPACE.md,
    paddingBottom: SAFE_BOTTOM + SPACE.md,
  },
  noteText: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
  },
})
