/**
 * story/[userId].tsx — Hikaye görüntüleyici
 * - Tam ekran görüntüleyici (Instagram tarzı)
 * - Üstte ilerleme çubukları (her hikaye için)
 * - Sol/sağ dokunma: önceki / sonraki
 * - Otomatik geçiş (5 sn)
 * - Görüntüleme işaretleme
 * - Kendi hikayen: sil seçeneği
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Dimensions,
  StatusBar, Alert, ActivityIndicator, Animated,
} from 'react-native'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { storyService, Story, StoryUser } from '../../services/story.service'
import { useAuthStore } from '../../store/authStore'
import { formatRelativeTime } from '../../utils/time'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../../constants/theme'

const { width: SW, height: SH } = Dimensions.get('window')
const STORY_DURATION = 5000 // ms

export default function StoryViewerScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>()
  const router = useRouter()
  const { user: me } = useAuthStore()

  const [storyUser, setStoryUser] = useState<StoryUser | null>(null)
  const [stories, setStories] = useState<Story[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [paused, setPaused] = useState(false)

  // Progress animation için Animated.Value
  const progress = useRef(new Animated.Value(0)).current
  const animRef = useRef<Animated.CompositeAnimation | null>(null)

  const isOwn = me?.id === userId

  // ── Hikayeleri yükle ─────────────────────────────────────────────────────────
  const loadStories = useCallback(async () => {
    try {
      const data = await storyService.getUserStories(userId as string)
      if (data) {
        setStoryUser(data.user)
        setStories(data.stories)
      }
    } catch (err) {
      if (__DEV__) console.error('[STORY VIEWER]', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => { loadStories() }, [loadStories])

  // ── Progress animasyonu ──────────────────────────────────────────────────────
  const startProgress = useCallback(() => {
    progress.setValue(0)
    animRef.current?.stop()

    animRef.current = Animated.timing(progress, {
      toValue: 1,
      duration: STORY_DURATION,
      useNativeDriver: false,
    })

    animRef.current.start(({ finished }) => {
      if (finished) goNext()
    })
  }, [progress])

  const pauseProgress = () => {
    animRef.current?.stop()
    setPaused(true)
  }

  const resumeProgress = () => {
    setPaused(false)
    animRef.current?.start(({ finished }) => {
      if (finished) goNext()
    })
  }

  useEffect(() => {
    if (stories.length > 0 && !loading && !paused) {
      startProgress()
      // Görüntüleme işareti
      const s = stories[currentIndex]
      if (s && !s.isViewed) storyService.viewStory(s.id)
    }
    return () => animRef.current?.stop()
  }, [currentIndex, stories, loading])

  // ── Navigasyon ───────────────────────────────────────────────────────────────
  const goPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1)
    } else {
      router.back()
    }
  }

  const goNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((i) => i + 1)
    } else {
      router.back()
    }
  }

  const handleDeleteStory = () => {
    const story = stories[currentIndex]
    if (!story) return
    Alert.alert('Hikayeyi Sil', 'Bu hikayeyi silmek istediğine emin misin?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil', style: 'destructive', onPress: async () => {
          try {
            await storyService.deleteStory(story.id)
            const updated = stories.filter((s) => s.id !== story.id)
            if (updated.length === 0) {
              router.back()
            } else {
              setStories(updated)
              setCurrentIndex(Math.min(currentIndex, updated.length - 1))
            }
          } catch (err) {
            if (__DEV__) console.error('[DELETE STORY]', err)
          }
        },
      },
    ])
  }

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.bg}>
        <StatusBar hidden />
        <ActivityIndicator color={COLORS.accent} />
      </View>
    )
  }

  if (stories.length === 0) {
    return (
      <View style={styles.bg}>
        <StatusBar hidden />
        <Text style={styles.noStory}>Hikaye bulunamadı</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
    )
  }

  const story = stories[currentIndex]

  return (
    <View style={styles.bg}>
      <StatusBar hidden />

      {/* Media */}
      <Image
        source={{ uri: story.mediaUrl }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
      />

      {/* Dim overlay */}
      <View style={styles.dimTop} />
      <View style={styles.dimBottom} />

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Progress bars */}
        <View style={styles.progressRow}>
          {stories.map((s, i) => (
            <View key={s.id} style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: i < currentIndex
                      ? '100%'
                      : i === currentIndex
                        ? progress.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0%', '100%'],
                        })
                        : '0%',
                  },
                ]}
              />
            </View>
          ))}
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.userRow}>
            <Image
              source={
                storyUser?.avatarUrl
                  ? { uri: storyUser.avatarUrl }
                  : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(storyUser?.displayName ?? 'U')}&background=1A1A2E&color=fff&size=80` }
              }
              style={styles.headerAvatar}
              contentFit="cover"
            />
            <View>
              <Text style={styles.headerName}>{storyUser?.displayName}</Text>
              <Text style={styles.headerTime}>{formatRelativeTime(story.createdAt)}</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            {isOwn && (
              <TouchableOpacity onPress={handleDeleteStory} hitSlop={8}>
                <Ionicons name="trash-outline" size={22} color="#fff" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {/* Caption */}
      {story.caption ? (
        <View style={styles.captionWrap}>
          <Text style={styles.caption}>{story.caption}</Text>
        </View>
      ) : null}

      {/* Touch areas */}
      <View style={styles.touchLayer} pointerEvents="box-none">
        {/* Sol: önceki */}
        <TouchableOpacity
          style={styles.touchLeft}
          onPress={goPrev}
          onLongPress={pauseProgress}
          onPressOut={resumeProgress}
          activeOpacity={1}
        />
        {/* Sağ: sonraki */}
        <TouchableOpacity
          style={styles.touchRight}
          onPress={goNext}
          onLongPress={pauseProgress}
          onPressOut={resumeProgress}
          activeOpacity={1}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  safeArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  // Gradient-like overlays
  dimTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  dimBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    backgroundColor: '#000',
    opacity: 0.4,
  },
  // Progress
  progressRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACE.sm,
    paddingTop: SPACE.sm,
    gap: 4,
  },
  progressTrack: {
    flex: 1,
    height: 2.5,
    backgroundColor: 'rgba(255,255,255,0.35)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.md,
    paddingTop: SPACE.sm,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: COLORS.border,
  },
  headerName: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerTime: {
    fontSize: FONT.xs,
    color: 'rgba(255,255,255,0.75)',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  closeBtn: {
    position: 'absolute',
    top: 40,
    right: SPACE.lg,
  },
  // Caption
  captionWrap: {
    position: 'absolute',
    bottom: 60,
    left: SPACE.lg,
    right: SPACE.lg,
  },
  caption: {
    fontSize: FONT.md,
    color: '#fff',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    lineHeight: 22,
  },
  // Touch areas
  touchLayer: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
  },
  touchLeft: {
    flex: 1,
  },
  touchRight: {
    flex: 2,
  },
  noStory: {
    color: '#fff',
    fontSize: FONT.md,
  },
})
