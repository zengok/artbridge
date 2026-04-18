/**
 * ReelItem.tsx — Tek bir Reel öğesi (tam ekran dikey video)
 * - expo-av Video bileşeni ile otomatik oynatma/durdurma
 * - Sağ kenar: beğeni / yorum / paylaşım / kaydet
 * - Alt: kullanıcı adı + başlık
 * - Dokunarak ses açma/kapama
 */
import { useState, useRef, useEffect, memo } from 'react'
import {
  View, Text, TouchableOpacity, Pressable, StyleSheet, Dimensions, ActivityIndicator,
} from 'react-native'
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av'
import { Image } from 'expo-image'
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withSequence, withTiming,
} from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { postService } from '../services/post.service'
import { Post } from '../types'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../constants/theme'

const { width: W, height: H } = Dimensions.get('window')
// Tab bar yüksekliği + safe area + status bar
const REEL_H = H

interface ReelItemProps {
  reel: Post
  isActive: boolean   // sadece görünür olan oynar
}

function ReelItem({ reel, isActive }: ReelItemProps) {
  const videoRef = useRef<Video>(null)
  const [muted, setMuted] = useState(false)
  const [buffering, setBuffering] = useState(true)
  const [paused, setPaused] = useState(false)
  const [liked, setLiked] = useState(reel.isLiked ?? false)
  const [likeCount, setLikeCount] = useState(reel.likeCount)
  const [saved, setSaved] = useState(reel.isSaved ?? false)

  // Büyük kalp animasyonu (double-tap)
  const [showHeart, setShowHeart] = useState(false)
  const bigHeartScale = useSharedValue(0)
  const bigHeartOpacity = useSharedValue(0)
  const heartBtnScale = useSharedValue(1)

  const doubleTapRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tapCount = useRef(0)

  // isActive değiştiğinde oynat/duraklat
  useEffect(() => {
    if (!videoRef.current) return
    if (isActive && !paused) {
      videoRef.current.playAsync()
    } else {
      videoRef.current.pauseAsync()
    }
  }, [isActive, paused])

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return
    setBuffering(status.isBuffering)
    if (status.didJustFinish) {
      // Loop
      videoRef.current?.setPositionAsync(0)
      videoRef.current?.playAsync()
    }
  }

  const togglePause = () => {
    setPaused((p) => !p)
  }

  const triggerLikeFromDoubleTap = async () => {
    if (liked) return
    setLiked(true)
    setLikeCount((c) => c + 1)
    heartBtnScale.value = withSequence(withSpring(1.5, { damping: 3 }), withSpring(1))
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    try {
      const res = await postService.toggleLike(reel.id)
      setLiked(res.liked)
      setLikeCount(res.likeCount)
    } catch {
      setLiked(false)
      setLikeCount((c) => c - 1)
    }
  }

  const handleVideoPress = () => {
    tapCount.current += 1
    if (tapCount.current === 1) {
      doubleTapRef.current = setTimeout(() => {
        tapCount.current = 0
        togglePause()
      }, 250)
    } else if (tapCount.current >= 2) {
      if (doubleTapRef.current) clearTimeout(doubleTapRef.current)
      tapCount.current = 0
      // Double-tap: like + büyük kalp
      setShowHeart(true)
      bigHeartScale.value = withSequence(
        withSpring(1.3, { damping: 5, stiffness: 200 }),
        withTiming(1, { duration: 80 })
      )
      bigHeartOpacity.value = withSequence(
        withTiming(1, { duration: 100 }),
        withTiming(0, { duration: 700 })
      )
      triggerLikeFromDoubleTap()
      setTimeout(() => setShowHeart(false), 900)
    }
  }

  const handleLike = async () => {
    const next = !liked
    setLiked(next)
    setLikeCount((c) => (next ? c + 1 : c - 1))
    heartBtnScale.value = withSequence(withSpring(1.5, { damping: 3 }), withSpring(1))
    await Haptics.impactAsync(next ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light)
    try {
      const res = await postService.toggleLike(reel.id)
      setLiked(res.liked)
      setLikeCount(res.likeCount)
    } catch {
      setLiked(!next)
      setLikeCount((c) => (next ? c - 1 : c + 1))
    }
  }

  const handleSave = async () => {
    const next = !saved
    setSaved(next)
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    try {
      await postService.toggleSave(reel.id)
    } catch {
      setSaved(!next)
    }
  }

  const bigHeartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bigHeartScale.value }],
    opacity: bigHeartOpacity.value,
  }))

  const heartBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBtnScale.value }],
  }))

  const mediaUri =
    (Array.isArray(reel.mediaUrls) && reel.mediaUrls.length > 0 ? reel.mediaUrls[0] : null) ?? null

  return (
    <View style={styles.container}>
      {/* ── Video ── */}
      <Pressable style={styles.videoWrap} onPress={handleVideoPress}>
        {mediaUri ? (
          <Video
            ref={videoRef}
            source={{ uri: mediaUri }}
            style={styles.video}
            resizeMode={ResizeMode.COVER}
            shouldPlay={isActive && !paused}
            isMuted={muted}
            isLooping={false}
            onPlaybackStatusUpdate={onPlaybackStatusUpdate}
            onLoad={() => setBuffering(false)}
          />
        ) : (
          // Fallback: thumbnail yoksa gradient arka plan
          <View style={styles.videoPlaceholder} />
        )}

        {/* Buffering göstergesi */}
        {buffering && isActive && (
          <ActivityIndicator
            size="large"
            color="#fff"
            style={StyleSheet.absoluteFill as any}
          />
        )}

        {/* Duraklama ikonu */}
        {paused && !buffering && (
          <View style={styles.pausedOverlay}>
            <Ionicons name="play" size={52} color="rgba(255,255,255,0.85)" />
          </View>
        )}

        {/* Double-tap büyük kalp */}
        {showHeart && (
          <Animated.View style={[styles.bigHeart, bigHeartStyle]}>
            <Ionicons name="heart" size={90} color="#fff" />
          </Animated.View>
        )}
      </Pressable>

      {/* ── Ses kapat/aç butonu ── */}
      <TouchableOpacity
        style={styles.muteBtn}
        onPress={() => setMuted((m) => !m)}
        hitSlop={8}
      >
        <Ionicons
          name={muted ? 'volume-mute' : 'volume-high'}
          size={20}
          color="#fff"
        />
      </TouchableOpacity>

      {/* ── Sağ: Aksiyon butonları ── */}
      <View style={styles.actions}>
        {/* Avatar */}
        <TouchableOpacity
          onPress={() => router.push(`/user/${reel.user.id}` as any)}
          style={styles.actionAvatar}
        >
          <Image
            source={
              reel.user.avatarUrl
                ? { uri: reel.user.avatarUrl }
                : { uri: `https://ui-avatars.com/api/?name=${reel.user.displayName}&background=1A1A2E&color=fff&size=80` }
            }
            style={styles.avatarImg}
            contentFit="cover"
            transition={150}
          />
          <View style={styles.followBadge}>
            <Ionicons name="add" size={12} color="#fff" />
          </View>
        </TouchableOpacity>

        {/* Beğeni */}
        <TouchableOpacity style={styles.actionBtn} onPress={handleLike}>
          <Animated.View style={heartBtnStyle}>
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={30}
              color={liked ? COLORS.accent : '#fff'}
            />
          </Animated.View>
          <Text style={styles.actionCount}>{likeCount}</Text>
        </TouchableOpacity>

        {/* Yorum */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push(`/post/${reel.id}` as any)}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={28} color="#fff" />
          <Text style={styles.actionCount}>{reel.commentCount}</Text>
        </TouchableOpacity>

        {/* Kaydet */}
        <TouchableOpacity style={styles.actionBtn} onPress={handleSave}>
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={28}
            color={saved ? COLORS.gold : '#fff'}
          />
        </TouchableOpacity>

        {/* Paylaş */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={async () => {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
            postService.sharePost(reel.id).catch(() => {})
          }}
        >
          <Ionicons name="share-social-outline" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* ── Alt: Kullanıcı + Başlık ── */}
      <View style={styles.info}>
        <TouchableOpacity
          onPress={() => router.push(`/user/${reel.user.id}` as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.username}>@{reel.user.username}</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={2}>
          {reel.title}
        </Text>
        {reel.description ? (
          <Text style={styles.description} numberOfLines={1}>
            {reel.description}
          </Text>
        ) : null}
      </View>
    </View>
  )
}

export default memo(ReelItem, (p, n) => p.reel.id === n.reel.id && p.isActive === n.isActive)

const styles = StyleSheet.create({
  container: {
    width: W,
    height: REEL_H,
    backgroundColor: '#000',
  },
  videoWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#111',
  },
  pausedOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  bigHeart: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  muteBtn: {
    position: 'absolute',
    top: 56,
    right: SPACE.lg,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: RADIUS.full,
    padding: 8,
  },
  // ── Sağ aksiyon sütunu ──
  actions: {
    position: 'absolute',
    right: SPACE.md,
    bottom: 120 + SAFE_BOTTOM,
    alignItems: 'center',
    gap: SPACE.xl,
  },
  actionAvatar: {
    position: 'relative',
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: COLORS.border,
  },
  followBadge: {
    position: 'absolute',
    bottom: -6,
    left: '50%',
    marginLeft: -9,
    width: 18,
    height: 18,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#000',
  },
  actionBtn: {
    alignItems: 'center',
    gap: 4,
  },
  actionCount: {
    fontSize: FONT.xs,
    fontWeight: WEIGHT.semibold,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  // ── Alt bilgi alanı ──
  info: {
    position: 'absolute',
    left: SPACE.lg,
    right: 72,
    bottom: 50 + SAFE_BOTTOM,
    gap: 4,
  },
  username: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.bold,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  title: {
    fontSize: FONT.sm,
    color: '#fff',
    fontWeight: WEIGHT.semibold,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    lineHeight: 20,
  },
  description: {
    fontSize: FONT.sm,
    color: 'rgba(255,255,255,0.8)',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
})
