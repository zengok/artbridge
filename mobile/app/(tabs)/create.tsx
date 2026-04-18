import { useState, useRef, useCallback } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { router } from 'expo-router'
import Slider from '@react-native-community/slider'
import { postService } from '../../services/post.service'
import videoUploadService from '../../services/video.service'
import { CATEGORIES, ArtCategory, VideoUploadState } from '../../types'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'
import { colors, spacing as TK_SPACE, radius as TK_RADIUS, typography } from '../../src/theme/tokens'


// ─── Medya Tipi Seçici ────────────────────────────────────────────────────────
type MediaTab = 'image' | 'video'

// ─── Video Düzenleyici Bileşeni ───────────────────────────────────────────────
interface VideoEditorProps {
  uri: string
  state: VideoUploadState
  onChangeAudio: (enabled: boolean) => void
  onChangeTrim: (start: number, end: number) => void
  onChangeAspectRatio: (ratio: string) => void
}

function VideoEditor({ uri, state, onChangeAudio, onChangeTrim, onChangeAspectRatio }: VideoEditorProps) {
  const videoRef = useRef<Video>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const duration = state.durationSeconds ?? 0

  const ASPECT_RATIOS = [
    { label: '1:1', value: '1:1' },
    { label: '16:9', value: '16:9' },
    { label: '9:16', value: '9:16' },
    { label: '4:5', value: '4:5' },
  ]

  const togglePlay = async () => {
    if (!videoRef.current) return
    if (isPlaying) {
      await videoRef.current.pauseAsync()
    } else {
      await videoRef.current.playAsync()
    }
    setIsPlaying(!isPlaying)
  }

  const onPlaybackUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return
    setPosition(status.positionMillis / 1000)
    if (status.didJustFinish) {
      setIsPlaying(false)
      videoRef.current?.setPositionAsync(0)
    }
  }

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <View style={editorStyles.container}>
      {/* Video Preview */}
      <View style={editorStyles.videoWrap}>
        <Video
          ref={videoRef}
          source={{ uri }}
          style={editorStyles.video}
          resizeMode={ResizeMode.CONTAIN}
          onPlaybackStatusUpdate={onPlaybackUpdate}
          isMuted={!state.audioEnabled}
          isLooping={false}
        />

        {/* Oynat/Durdur butonu */}
        <TouchableOpacity style={editorStyles.playBtn} onPress={togglePlay} activeOpacity={0.8}>
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={28}
            color={COLORS.textPrimary}
          />
        </TouchableOpacity>

        {/* Ses ikonu */}
        <TouchableOpacity
          style={editorStyles.muteBtn}
          onPress={() => onChangeAudio(!state.audioEnabled)}
          activeOpacity={0.8}
        >
          <Ionicons
            name={state.audioEnabled ? 'volume-high' : 'volume-mute'}
            size={20}
            color={COLORS.textPrimary}
          />
        </TouchableOpacity>
      </View>

      {/* Süre göstergesi */}
      {duration > 0 && (
        <Text style={editorStyles.durationText}>
          {formatTime(position)} / {formatTime(duration)}
        </Text>
      )}

      {/* ── Ses Kontrolü ── */}
      <View style={editorStyles.section}>
        <Text style={editorStyles.sectionTitle}>Ses</Text>
        <View style={editorStyles.row}>
          <TouchableOpacity
            style={[editorStyles.toggleBtn, state.audioEnabled && editorStyles.toggleActive]}
            onPress={() => onChangeAudio(true)}
            activeOpacity={0.8}
          >
            <Ionicons
              name="volume-high"
              size={18}
              color={state.audioEnabled ? COLORS.accent : COLORS.textMuted}
            />
            <Text style={[editorStyles.toggleText, state.audioEnabled && editorStyles.toggleTextActive]}>
              Açık
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[editorStyles.toggleBtn, !state.audioEnabled && editorStyles.toggleActive]}
            onPress={() => onChangeAudio(false)}
            activeOpacity={0.8}
          >
            <Ionicons
              name="volume-mute"
              size={18}
              color={!state.audioEnabled ? COLORS.accent : COLORS.textMuted}
            />
            <Text style={[editorStyles.toggleText, !state.audioEnabled && editorStyles.toggleTextActive]}>
              Sessiz
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Kırpma (Trim) ── */}
      {duration > 0 && (
        <View style={editorStyles.section}>
          <View style={editorStyles.trimHeader}>
            <Text style={editorStyles.sectionTitle}>Kırpma</Text>
            <Text style={editorStyles.trimRange}>
              {formatTime(state.trimStart)} – {formatTime(state.trimEnd ?? duration)}
            </Text>
          </View>

          {/* Başlangıç */}
          <Text style={editorStyles.sliderLabel}>
            Başlangıç: {formatTime(state.trimStart)}
          </Text>
          <Slider
            style={editorStyles.slider}
            minimumValue={0}
            maximumValue={Math.max(0, (state.trimEnd ?? duration) - 1)}
            value={state.trimStart}
            onValueChange={(v) => onChangeTrim(v, state.trimEnd ?? duration)}
            minimumTrackTintColor={COLORS.accent}
            maximumTrackTintColor={COLORS.border}
            thumbTintColor={COLORS.accent}
          />

          {/* Bitiş */}
          <Text style={editorStyles.sliderLabel}>
            Bitiş: {formatTime(state.trimEnd ?? duration)}
          </Text>
          <Slider
            style={editorStyles.slider}
            minimumValue={Math.min(duration, state.trimStart + 1)}
            maximumValue={duration}
            value={state.trimEnd ?? duration}
            onValueChange={(v) => onChangeTrim(state.trimStart, v)}
            minimumTrackTintColor={COLORS.accent}
            maximumTrackTintColor={COLORS.border}
            thumbTintColor={COLORS.accent}
          />

          <Text style={editorStyles.trimDuration}>
            Toplam süre:{' '}
            {formatTime((state.trimEnd ?? duration) - state.trimStart)}
          </Text>
        </View>
      )}

      {/* ── En/Boy Oranı ── */}
      <View style={editorStyles.section}>
        <Text style={editorStyles.sectionTitle}>Oran</Text>
        <View style={editorStyles.aspectRow}>
          {ASPECT_RATIOS.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[
                editorStyles.aspectBtn,
                state.aspectRatio === r.value && editorStyles.aspectBtnActive,
              ]}
              onPress={() => onChangeAspectRatio(r.value)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  editorStyles.aspectText,
                  state.aspectRatio === r.value && editorStyles.aspectTextActive,
                ]}
              >
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  )
}

// ─── Ana Create Ekranı ────────────────────────────────────────────────────────
export default function CreateScreen() {
  const [mediaTab, setMediaTab] = useState<MediaTab>('image')
  // contentType: yalnızca video sekmesinde etkin ("POST" = normal video, "REEL" = kısa dikey reel)
  const [contentType, setContentType] = useState<'POST' | 'REEL'>('POST')

  // Fotoğraf state
  const [imageUri, setImageUri] = useState<string | null>(null)

  // Video state
  const [videoState, setVideoState] = useState<VideoUploadState>({
    step: 'idle',
    audioEnabled: true,
    trimStart: 0,
    trimEnd: undefined,
    uploadProgress: 0,
  })

  // Ortak form state
  const [category, setCategory] = useState<ArtCategory | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStatus, setUploadStatus] = useState('')

  // Düzenleyici modal (video)
  const [editorVisible, setEditorVisible] = useState(false)

  const catColor = (value: string): string =>
    (COLORS[value as keyof typeof COLORS] as string) ?? COLORS.accent

  // ── Fotoğraf Seçme ──────────────────────────────────────────────────────────
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Fotoğraflarınıza erişim izni vermeniz gerekiyor.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    })
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri)
    }
  }

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Kamera erişim izni gerekiyor.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    })
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri)
    }
  }

  const showImageOptions = () => {
    Alert.alert('Fotoğraf Ekle', 'Kaynak seçin', [
      { text: 'Galeri', onPress: pickImage },
      { text: 'Kamera', onPress: takePhoto },
      { text: 'İptal', style: 'cancel' },
    ])
  }

  // ── Video Seçme ─────────────────────────────────────────────────────────────
  const pickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Galeriye erişim izni vermeniz gerekiyor.')
      return
    }
    const isReel = contentType === 'REEL'
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'videos',
      allowsEditing: false,
      quality: 1,
      videoMaxDuration: isReel ? 60 : 180, // Reels: 60s, Video: 3dk
    })
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0]
      setVideoState({
        step: 'editing',
        uri: asset.uri,
        mimeType: videoUploadService.getMimeTypeFromUri(asset.uri),
        fileSizeBytes: 0,
        durationSeconds: asset.duration ? asset.duration / 1000 : undefined,
        width: asset.width,
        height: asset.height,
        audioEnabled: true,
        trimStart: 0,
        trimEnd: asset.duration ? asset.duration / 1000 : undefined,
        // Reels için varsayılan oran 9:16 (dikey)
        aspectRatio: isReel ? '9:16' : (asset.width && asset.height
          ? `${asset.width}:${asset.height}`
          : '1:1'),
        uploadProgress: 0,
      })
      setEditorVisible(true)
    }
  }

  const recordVideo = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Kamera erişim izni gerekiyor.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: 'videos',
      allowsEditing: false,
      quality: 1,
      videoMaxDuration: contentType === 'REEL' ? 60 : 180,
    })
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0]
      setVideoState({
        step: 'editing',
        uri: asset.uri,
        mimeType: videoUploadService.getMimeTypeFromUri(asset.uri),
        fileSizeBytes: 0,
        durationSeconds: asset.duration ? asset.duration / 1000 : undefined,
        width: asset.width,
        height: asset.height,
        audioEnabled: true,
        trimStart: 0,
        trimEnd: asset.duration ? asset.duration / 1000 : undefined,
        aspectRatio: '9:16',
        uploadProgress: 0,
      })
      setEditorVisible(true)
    }
  }

  const showVideoOptions = () => {
    Alert.alert('Video Ekle', 'Kaynak seçin', [
      { text: 'Galeriden Seç', onPress: pickVideo },
      { text: 'Video Çek', onPress: recordVideo },
      { text: 'İptal', style: 'cancel' },
    ])
  }

  // ── Video düzenleyici callbacks ─────────────────────────────────────────────
  const handleAudioChange = useCallback((enabled: boolean) => {
    setVideoState((s) => ({ ...s, audioEnabled: enabled }))
  }, [])

  const handleTrimChange = useCallback((start: number, end: number) => {
    setVideoState((s) => ({ ...s, trimStart: start, trimEnd: end }))
  }, [])

  const handleAspectRatioChange = useCallback((ratio: string) => {
    setVideoState((s) => ({ ...s, aspectRatio: ratio }))
  }, [])

  // ── Form sıfırla ────────────────────────────────────────────────────────────
  const resetForm = () => {
    setImageUri(null)
    setVideoState({
      step: 'idle',
      audioEnabled: true,
      trimStart: 0,
      trimEnd: undefined,
      uploadProgress: 0,
    })
    setCategory(null)
    setTitle('')
    setDescription('')
    setUploadProgress(0)
    setUploadStatus('')
    setEditorVisible(false)
    setContentType('POST')
  }

  // ── Fotoğraf Paylaş ─────────────────────────────────────────────────────────
  const handleSubmitImage = async () => {
    if (!imageUri) { Alert.alert('Eksik', 'Lütfen bir fotoğraf seçin'); return }
    if (!category) { Alert.alert('Eksik', 'Lütfen bir kategori seçin'); return }
    if (title.trim().length < 3) { Alert.alert('Hata', 'Başlık en az 3 karakter olmalı'); return }

    setLoading(true)
    setUploadProgress(20)
    setUploadStatus('Fotoğraf yükleniyor...')

    try {
      setUploadProgress(40)
      const uploadResult = await postService.uploadMedia(imageUri, 'image')
      setUploadProgress(70)
      setUploadStatus('Gönderi oluşturuluyor...')

      await postService.createPost({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        mediaUrls: [uploadResult.url],
        thumbnailUrl: uploadResult.thumbnailUrl,
        mediaType: 'image',
      })

      setUploadProgress(100)
      Alert.alert('Başarılı 🎉', 'Fotoğrafın paylaşıldı!', [
        { text: 'Tamam', onPress: () => { resetForm(); router.replace('/(tabs)') } },
      ])
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { error?: string } } })?.response?.data?.error
      Alert.alert('Hata', msg || 'Gönderi oluşturulamadı')
    } finally {
      setLoading(false)
      setUploadProgress(0)
      setUploadStatus('')
    }
  }

  // ── Video Paylaş (3 adım) ───────────────────────────────────────────────────
  const handleSubmitVideo = async () => {
    if (!videoState.uri) { Alert.alert('Eksik', 'Lütfen bir video seçin'); return }
    if (!category) { Alert.alert('Eksik', 'Lütfen bir kategori seçin'); return }
    if (title.trim().length < 3) { Alert.alert('Hata', 'Başlık en az 3 karakter olmalı'); return }

    setLoading(true)
    setEditorVisible(false)

    try {
      // ── Adım 1: Dosya boyutunu al + presigned URL ──
      setUploadProgress(5)
      setUploadStatus('Hazırlanıyor...')

      const fileSizeBytes = await videoUploadService.getFileSizeBytes(videoState.uri)
      const mimeType = videoState.mimeType ?? videoUploadService.getMimeTypeFromUri(videoState.uri)

      const job = await videoUploadService.initiateVideoUpload(mimeType, fileSizeBytes)

      setVideoState((s) => ({ ...s, uploadJobId: job.uploadJobId, uploadUrl: job.uploadUrl, step: 'uploading' }))

      // ── Adım 2: S3'e yükle ──
      setUploadStatus('Video yükleniyor...')
      await videoUploadService.uploadVideoToS3(
        job.uploadUrl,
        videoState.uri,
        mimeType,
        (percent) => {
          setUploadProgress(5 + Math.round(percent * 0.80)) // %5–%85 arası
        }
      )

      // ── Adım 3: Metadata onayla ──
      setUploadProgress(88)
      setUploadStatus('Video işleniyor...')

      await videoUploadService.confirmVideoUpload(job.uploadJobId, {
        durationSeconds: videoState.durationSeconds,
        width: videoState.width,
        height: videoState.height,
        audioEnabled: videoState.audioEnabled,
      })

      // ── Adım 4: Post oluştur ──
      setUploadProgress(95)
      setUploadStatus('Gönderi oluşturuluyor...')

      await videoUploadService.createVideoPost({
        uploadJobId: job.uploadJobId,
        title: title.trim(),
        description: description.trim() || undefined,
        category: category!,
        contentType,
      })

      setUploadProgress(100)
      const successMsg = contentType === 'REEL' ? 'Reel\'in paylaşıldı! 🎬' : 'Videon paylaşıldı!'
      Alert.alert('Başarılı 🎉', successMsg, [
        { text: 'Tamam', onPress: () => { resetForm(); router.replace('/(tabs)') } },
      ])
    } catch (error: unknown) {
      // Başarısız yüklemeyi temizle
      if (videoState.uploadJobId) {
        videoUploadService.cancelVideoUpload(videoState.uploadJobId)
      }
      const e = error as { response?: { data?: { error?: string } }; message?: string }
      Alert.alert('Hata', e.response?.data?.error || e.message || 'Video yüklenemedi')
      setVideoState((s) => ({ ...s, step: 'error' }))
    } finally {
      setLoading(false)
      setUploadProgress(0)
      setUploadStatus('')
    }
  }

  const handleSubmit = mediaTab === 'image' ? handleSubmitImage : handleSubmitVideo

  const canSubmit =
    !loading &&
    !!category &&
    title.trim().length >= 3 &&
    (mediaTab === 'image' ? !!imageUri : !!videoState.uri)

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {mediaTab === 'video' && contentType === 'REEL' ? 'Yeni Reel' : 'Yeni Gönderi'}
          </Text>
          <TouchableOpacity
            style={[styles.submitBtn, !canSubmit && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={!canSubmit}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.textOnAccent} size="small" />
            ) : (
              <Text style={styles.submitBtnText}>Paylaş</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Medya Tipi Tab */}
        <View style={styles.tabRow}>
          {(['image', 'video'] as MediaTab[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, mediaTab === tab && styles.tabActive]}
              onPress={() => { setMediaTab(tab); resetForm() }}
              disabled={loading}
            >
              <Ionicons
                name={tab === 'image' ? 'image-outline' : 'videocam-outline'}
                size={16}
                color={mediaTab === tab ? COLORS.accent : COLORS.textMuted}
              />
              <Text style={[styles.tabText, mediaTab === tab && styles.tabTextActive]}>
                {tab === 'image' ? 'Fotoğraf' : 'Video'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Gönderi / Reels toggle — yalnızca Video sekmesinde görünür */}
        {mediaTab === 'video' && (
          <View style={styles.contentTypeRow}>
            <TouchableOpacity
              style={[styles.ctBtn, contentType === 'POST' && styles.ctBtnActive]}
              onPress={() => { setContentType('POST'); setVideoState(s => ({ ...s, step: 'idle', uri: undefined })) }}
              disabled={loading}
            >
              <Ionicons
                name="videocam-outline"
                size={15}
                color={contentType === 'POST' ? COLORS.accent : COLORS.textSecondary}
              />
              <Text style={[styles.ctText, contentType === 'POST' && styles.ctTextActive]}>
                Gönderi
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.ctBtn, contentType === 'REEL' && styles.ctBtnActiveReel]}
              onPress={() => { setContentType('REEL'); setVideoState(s => ({ ...s, step: 'idle', uri: undefined })) }}
              disabled={loading}
            >
              <Ionicons
                name="play-circle-outline"
                size={15}
                color={contentType === 'REEL' ? '#fff' : COLORS.textSecondary}
              />
              <Text style={[styles.ctText, contentType === 'REEL' && styles.ctTextActiveReel]}>
                Reels
              </Text>
              {contentType === 'REEL' && (
                <View style={styles.ctBadge}>
                  <Text style={styles.ctBadgeText}>9:16 · maks 60s</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Medya Seçim Alanı ── */}
          {mediaTab === 'image' ? (
            <TouchableOpacity
              style={styles.mediaContainer}
              onPress={showImageOptions}
              disabled={loading}
              activeOpacity={0.8}
            >
              {imageUri ? (
                <>
                  <Image source={{ uri: imageUri }} style={styles.mediaPreview} contentFit="cover" />
                  <View style={styles.mediaOverlay}>
                    <Ionicons name="camera-outline" size={14} color={COLORS.textPrimary} />
                    <Text style={styles.mediaOverlayText}>Değiştir</Text>
                  </View>
                </>
              ) : (
                <View style={styles.mediaPlaceholder}>
                  <Ionicons name="image-outline" size={52} color={COLORS.textMuted} />
                  <Text style={styles.mediaPlaceholderText}>Fotoğraf Ekle</Text>
                  <Text style={styles.mediaPlaceholderSub}>Galeriden seç veya kameradan çek</Text>
                </View>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.mediaContainer}
              onPress={videoState.uri ? () => setEditorVisible(true) : showVideoOptions}
              disabled={loading}
              activeOpacity={0.8}
            >
              {videoState.uri ? (
                <>
                  {/* Video thumbnail / player küçük önizleme */}
                  <View style={styles.videoThumbWrap}>
                    <Video
                      source={{ uri: videoState.uri }}
                      style={styles.mediaPreview}
                      resizeMode={ResizeMode.COVER}
                      isMuted
                      shouldPlay={false}
                    />
                    {/* Ses durumu rozeti */}
                    <View style={styles.videoBadge}>
                      <Ionicons
                        name={videoState.audioEnabled ? 'volume-high' : 'volume-mute'}
                        size={12}
                        color={COLORS.textPrimary}
                      />
                    </View>
                    {/* Süre rozeti */}
                    {videoState.durationSeconds != null && (
                      <View style={[styles.videoBadge, { left: undefined, right: SPACE.md }]}>
                        <Ionicons name="time-outline" size={11} color={COLORS.textPrimary} />
                        <Text style={styles.videoBadgeText}>
                          {Math.floor((videoState.trimEnd ?? videoState.durationSeconds) - videoState.trimStart)}s
                        </Text>
                      </View>
                    )}
                  </View>
                  {/* Düzenle overlay */}
                  <View style={styles.mediaOverlay}>
                    <Ionicons name="create-outline" size={14} color={COLORS.textPrimary} />
                    <Text style={styles.mediaOverlayText}>Düzenle</Text>
                  </View>
                  {/* Değiştir butonu */}
                  <TouchableOpacity
                    style={styles.changeVideoBtn}
                    onPress={showVideoOptions}
                    disabled={loading}
                  >
                    <Ionicons name="swap-horizontal" size={14} color={COLORS.textPrimary} />
                    <Text style={styles.mediaOverlayText}>Değiştir</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={styles.mediaPlaceholder}>
                  <Ionicons name="videocam-outline" size={52} color={COLORS.textMuted} />
                  <Text style={styles.mediaPlaceholderText}>Video Ekle</Text>
                  <Text style={styles.mediaPlaceholderSub}>
                    Galeriden seç veya kameran ile kaydet
                  </Text>
                  <Text style={styles.mediaPlaceholderHint}>En fazla 3 dakika, max 100MB</Text>
                </View>
              )}
            </TouchableOpacity>
          )}

          {/* Upload Progress */}
          {loading && uploadProgress > 0 && (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${uploadProgress}%` as `${number}%` }]} />
              </View>
              <Text style={styles.progressText}>{uploadStatus || 'Yükleniyor...'} %{uploadProgress}</Text>
            </View>
          )}

          {/* Kategori */}
          <Text style={styles.label}>Kategori</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat.value
              const color = catColor(cat.value)
              return (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.chip,
                    active && { backgroundColor: color + '22', borderColor: color },
                  ]}
                  onPress={() => setCategory(cat.value)}
                  disabled={loading}
                >
                  <Text style={styles.chipIcon}>{cat.icon}</Text>
                  <Text style={[styles.chipText, active && { color, fontWeight: WEIGHT.semibold }]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>

          {/* Başlık */}
          <Text style={styles.label}>Başlık</Text>
          <TextInput
            style={styles.input}
            placeholder="Eserinize bir başlık verin..."
            placeholderTextColor={COLORS.textMuted}
            value={title}
            onChangeText={setTitle}
            maxLength={200}
            editable={!loading}
          />
          <Text style={styles.charCount}>{title.length}/200</Text>

          {/* Açıklama */}
          <Text style={styles.label}>Açıklama (opsiyonel)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Eseriniz hakkında bir şeyler yazın..."
            placeholderTextColor={COLORS.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            maxLength={2000}
            textAlignVertical="top"
            editable={!loading}
          />
          <Text style={styles.charCount}>{description.length}/2000</Text>

          <View style={{ height: SAFE_BOTTOM + SPACE.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Video Düzenleyici Modal ── */}
      <Modal
        visible={editorVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditorVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setEditorVisible(false)}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Video Düzenle</Text>
            <TouchableOpacity
              style={styles.modalDoneBtn}
              onPress={() => setEditorVisible(false)}
            >
              <Text style={styles.modalDoneText}>Tamam</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: SPACE.xxl }}
          >
            {videoState.uri && (
              <VideoEditor
                uri={videoState.uri}
                state={videoState}
                onChangeAudio={handleAudioChange}
                onChangeTrim={handleTrimChange}
                onChangeAspectRatio={handleAspectRatioChange}
              />
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: TK_SPACE.lg,
    paddingVertical: TK_SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontFamily: typography.serif,
    fontSize: 20,
    color: colors.ink,
  },
  submitBtn: {
    backgroundColor: colors.ink,
    paddingHorizontal: TK_SPACE.lg,
    paddingVertical: TK_SPACE.sm,
    borderRadius: TK_RADIUS.pill,
    minWidth: 80,
    alignItems: 'center',
  },
  submitBtnDisabled: { backgroundColor: colors.border },
  submitBtnText: {
    fontFamily: typography.sansMedium,
    color: colors.cream,
    fontSize: 13,
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
    paddingVertical: SPACE.md,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.accent,
  },
  tabText: { fontSize: FONT.sm, color: COLORS.textMuted, fontWeight: WEIGHT.medium },
  tabTextActive: { color: COLORS.accent, fontWeight: WEIGHT.semibold },

  scroll: { flex: 1 },
  content: { padding: TK_SPACE.lg },

  // Medya
  mediaContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: TK_RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: colors.white,
    marginBottom: TK_SPACE.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  mediaPreview: { width: '100%', height: '100%' },
  mediaOverlay: {
    position: 'absolute',
    top: SPACE.md,
    left: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    backgroundColor: COLORS.bgOverlay,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
  },
  mediaOverlayText: {
    color: COLORS.textPrimary,
    fontSize: FONT.xs,
    fontWeight: WEIGHT.semibold,
  },
  mediaPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  mediaPlaceholderText: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textSecondary,
  },
  mediaPlaceholderSub: { fontSize: FONT.sm, color: COLORS.textMuted },
  mediaPlaceholderHint: { fontSize: FONT.xs, color: COLORS.textMuted },

  // Video spesifik
  videoThumbWrap: { width: '100%', height: '100%', position: 'relative' },
  videoBadge: {
    position: 'absolute',
    bottom: SPACE.md,
    left: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.bgOverlay,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  videoBadgeText: { fontSize: 10, color: COLORS.textPrimary, fontWeight: WEIGHT.semibold },
  changeVideoBtn: {
    position: 'absolute',
    top: SPACE.md,
    right: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    backgroundColor: COLORS.bgOverlay,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
  },

  // Progress
  progressWrap: { marginBottom: SPACE.xl, gap: SPACE.sm },
  progressTrack: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.full,
  },
  progressText: { fontSize: FONT.xs, color: COLORS.textMuted, textAlign: 'center' },

  // Labels
  label: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.muted,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginBottom: TK_SPACE.sm,
    marginTop: TK_SPACE.sm,
  },

  // Chips
  chipsRow: {
    paddingVertical: SPACE.xs,
    gap: SPACE.sm,
    marginBottom: SPACE.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
  },
  chipIcon: { fontSize: 14 },
  chipText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.medium,
    color: COLORS.textSecondary,
  },

  // Input
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: TK_RADIUS.md,
    paddingHorizontal: TK_SPACE.md,
    paddingVertical: TK_SPACE.md,
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.ink,
  },
  textArea: { minHeight: 100, paddingTop: TK_SPACE.md },
  charCount: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.muted,
    textAlign: 'right',
    marginTop: TK_SPACE.xs,
    marginBottom: TK_SPACE.md,
  },

  // Gönderi / Reels içerik tipi toggle
  contentTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    gap: SPACE.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: COLORS.bgCard,
  },
  ctBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.md,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ctBtnActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent + '1A',
  },
  ctBtnActiveReel: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent,
  },
  ctText: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    fontWeight: WEIGHT.medium,
  },
  ctTextActive: {
    color: COLORS.accent,
    fontWeight: WEIGHT.semibold,
  },
  ctTextActiveReel: {
    color: '#fff',
    fontWeight: WEIGHT.semibold,
  },
  ctBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ctBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: WEIGHT.semibold,
  },

  // Modal
  modalContainer: { flex: 1, backgroundColor: COLORS.bg },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  modalTitle: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  modalDoneBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
  },
  modalDoneText: {
    color: COLORS.textOnAccent,
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
  },
})

// ─── Editor Styles ────────────────────────────────────────────────────────────
const editorStyles = StyleSheet.create({
  container: { paddingHorizontal: SPACE.lg },

  videoWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    position: 'relative',
    marginBottom: SPACE.md,
  },
  video: { width: '100%', height: '100%' },

  playBtn: {
    position: 'absolute',
    bottom: SPACE.md,
    left: SPACE.md,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: RADIUS.full,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteBtn: {
    position: 'absolute',
    bottom: SPACE.md,
    right: SPACE.md,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: RADIUS.full,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationText: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: SPACE.lg,
  },

  section: {
    marginBottom: SPACE.xl,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    paddingTop: SPACE.lg,
  },
  sectionTitle: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.bold,
    color: COLORS.textSecondary,
    marginBottom: SPACE.md,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  row: { flexDirection: 'row', gap: SPACE.md },

  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    paddingVertical: SPACE.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
  },
  toggleActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent + '15',
  },
  toggleText: { fontSize: FONT.sm, color: COLORS.textMuted, fontWeight: WEIGHT.medium },
  toggleTextActive: { color: COLORS.accent, fontWeight: WEIGHT.semibold },

  trimHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACE.md,
  },
  trimRange: { fontSize: FONT.xs, color: COLORS.textMuted },
  sliderLabel: { fontSize: FONT.xs, color: COLORS.textMuted, marginBottom: 2 },
  slider: { width: '100%', height: 36 },
  trimDuration: {
    fontSize: FONT.xs,
    color: COLORS.accent,
    textAlign: 'center',
    fontWeight: WEIGHT.semibold,
    marginTop: SPACE.sm,
  },

  aspectRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
    flexWrap: 'wrap',
  },
  aspectBtn: {
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
  },
  aspectBtnActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent + '15',
  },
  aspectText: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    fontWeight: WEIGHT.medium,
  },
  aspectTextActive: {
    color: COLORS.accent,
    fontWeight: WEIGHT.semibold,
  },
})
