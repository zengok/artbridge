import { memo, useState, useRef, useCallback } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Dimensions, Pressable,
} from 'react-native'
import { Image } from 'expo-image'
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withSequence, withTiming,
} from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { postService } from '../services/post.service'
import { Post, CATEGORIES } from '../types'
import { formatRelativeTime } from '../utils/time'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../constants/theme'

const { width: W } = Dimensions.get('window')
const MEDIA_H = W * 0.75   // Kompakt oran — Facebook gibi
const DOUBLE_TAP_DELAY = 300  // ms

interface PostCardProps {
  post: Post
  onComment?: () => void
  onUserPress?: (userId: string) => void
}

function PostCard({ post, onComment, onUserPress }: PostCardProps) {
  const [liked, setLiked] = useState(post.isLiked ?? false)
  const [likeCount, setLikeCount] = useState(post.likeCount)
  const [saved, setSaved] = useState(post.isSaved ?? false)
  const [shared, setShared] = useState(false)
  const [shareCount, setShareCount] = useState(post.shareCount ?? 0)
  const [showHeart, setShowHeart] = useState(false)

  // Like animasyonu (buton)
  const heartScale = useSharedValue(1)
  // Double-tap büyük kalp animasyonu (media üstü)
  const bigHeartScale = useSharedValue(0)
  const bigHeartOpacity = useSharedValue(0)

  // Double-tap state
  const tapCount = useRef(0)
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }))

  const bigHeartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bigHeartScale.value }],
    opacity: bigHeartOpacity.value,
  }))

  const triggerLike = useCallback(async () => {
    if (liked) return   // double-tap sadece beğenmek için; zaten beğendiyse atla
    setLiked(true)
    setLikeCount((c) => c + 1)
    heartScale.value = withSequence(withSpring(1.4, { damping: 3 }), withSpring(1))
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    try {
      const res = await postService.toggleLike(post.id)
      setLiked(res.liked)
      setLikeCount(res.likeCount)
    } catch {
      setLiked(false)
      setLikeCount((c) => c - 1)
    }
  }, [liked, post.id])

  const handleLike = useCallback(async () => {
    const next = !liked
    setLiked(next)
    setLikeCount((c) => (next ? c + 1 : c - 1))
    heartScale.value = withSequence(withSpring(1.4, { damping: 3 }), withSpring(1))
    await Haptics.impactAsync(
      next ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light
    )
    try {
      const res = await postService.toggleLike(post.id)
      setLiked(res.liked)
      setLikeCount(res.likeCount)
    } catch {
      setLiked(!next)
      setLikeCount((c) => (next ? c - 1 : c + 1))
    }
  }, [liked, post.id])

  const handleMediaPress = useCallback(() => {
    tapCount.current += 1
    if (tapCount.current === 1) {
      tapTimer.current = setTimeout(() => {
        tapCount.current = 0
        // Tek tıklama: post detayına git
        router.push(`/post/${post.id}`)
      }, DOUBLE_TAP_DELAY)
    } else if (tapCount.current === 2) {
      if (tapTimer.current) clearTimeout(tapTimer.current)
      tapCount.current = 0
      // Double-tap: like + büyük kalp animasyonu
      setShowHeart(true)
      bigHeartScale.value = withSequence(
        withSpring(1.2, { damping: 6, stiffness: 180 }),
        withTiming(1, { duration: 100 })
      )
      bigHeartOpacity.value = withSequence(
        withTiming(1, { duration: 150 }),
        withTiming(0, { duration: 600, }, () => {
          bigHeartOpacity.value = 0
          bigHeartScale.value = 0
        })
      )
      triggerLike()
      setTimeout(() => setShowHeart(false), 800)
    }
  }, [post.id, triggerLike])

  const handleShare = useCallback(async () => {
    setShared(true)
    setShareCount((c) => c + 1)
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    try {
      await postService.sharePost(post.id)
    } catch {
      setShared(false)
      setShareCount((c) => c - 1)
    }
  }, [post.id])

  const handleSave = useCallback(async () => {
    const next = !saved
    setSaved(next)
    await Haptics.impactAsync(
      next ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light
    )
    try {
      await postService.toggleSave(post.id)
    } catch {
      setSaved(!next)
    }
  }, [saved, post.id])

  const cat = CATEGORIES.find((c) => c.value === post.category)
  const catColor = (COLORS[post.category as keyof typeof COLORS] as string) ?? COLORS.textMuted

  return (
    <View style={styles.card}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerLeft}
          onPress={() => onUserPress ? onUserPress(post.userId) : router.push(`/user/${post.userId}`)}
          activeOpacity={0.7}
        >
          <Image
            source={
              post.user.avatarUrl
                ? { uri: post.user.avatarUrl }
                : { uri: `https://ui-avatars.com/api/?name=${post.user.displayName}&background=1A1A2E&color=fff&size=80` }
            }
            style={styles.avatar}
            contentFit="cover"
            transition={200}
          />
          <View style={styles.headerMeta}>
            <Text style={styles.displayName}>{post.user.displayName}</Text>
            <View style={styles.headerSubRow}>
              <Text style={styles.username}>@{post.user.username}</Text>
              <Text style={styles.dotSep}>·</Text>
              <Text style={styles.timeText}>{formatRelativeTime(post.createdAt)}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Sağ: kategori badge + bookmark + üç nokta */}
        <View style={styles.headerRight}>
          <View style={[styles.catBadge, { backgroundColor: catColor + '22', borderColor: catColor + '55' }]}>
            <Text style={[styles.catText, { color: catColor }]}>
              {cat?.icon}  {cat?.label}
            </Text>
          </View>
          <TouchableOpacity onPress={handleSave} hitSlop={8}>
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={saved ? COLORS.gold : COLORS.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity hitSlop={8}>
            <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Caption ── */}
      <View style={styles.caption}>
        <Text style={styles.title} numberOfLines={2}>{post.title}</Text>
        {post.description ? (
          <Text style={styles.description} numberOfLines={2}>{post.description}</Text>
        ) : null}
      </View>

      {/* ── Media (double-tap destekli) ── */}
      {(() => {
        const mediaUri =
          (Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0 ? post.mediaUrls[0] : null) ||
          post.thumbnailUrl ||
          null
        if (!mediaUri) return null
        return (
          <Pressable onPress={handleMediaPress} style={styles.mediaWrapper}>
            <Image
              source={{ uri: mediaUri }}
              style={styles.media}
              contentFit="cover"
              transition={300}
              placeholder={{ blurhash: 'LGF5?xYk^6#M@-5c,1Ex@@or[Q6.' }}
            />
            {/* Double-tap büyük kalp */}
            {showHeart && (
              <Animated.View style={[styles.bigHeart, bigHeartStyle]}>
                <Ionicons name="heart" size={80} color="#fff" />
              </Animated.View>
            )}
          </Pressable>
        )
      })()}

      {/* ── Counts row ── */}
      {(likeCount > 0 || post.commentCount > 0 || shareCount > 0) && (
        <View style={styles.countsRow}>
          {likeCount > 0 && (
            <Text style={styles.countText}>
              👍 {likeCount}
            </Text>
          )}
          <View style={styles.countsRight}>
            {post.commentCount > 0 && (
              <Text style={styles.countText}>{post.commentCount} yorum</Text>
            )}
            {shareCount > 0 && (
              <Text style={styles.countText}>{shareCount} paylaşım</Text>
            )}
          </View>
        </View>
      )}

      {/* ── Divider ── */}
      <View style={styles.divider} />

      {/* ── Actions (3'lü buton) ── */}
      <View style={styles.actions}>
        <TouchableOpacity onPress={handleLike} style={styles.actionBtn}>
          <Animated.View style={heartStyle}>
            <Ionicons
              name={liked ? 'thumbs-up' : 'thumbs-up-outline'}
              size={20}
              color={liked ? COLORS.accent : COLORS.textSecondary}
            />
          </Animated.View>
          <Text style={[styles.actionLabel, liked && { color: COLORS.accent }]}>Beğen</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onComment} style={styles.actionBtn}>
          <Ionicons name="chatbubble-outline" size={20} color={COLORS.textSecondary} />
          <Text style={styles.actionLabel}>Yorum Yap</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleShare} style={styles.actionBtn}>
          <Ionicons
            name={shared ? 'share' : 'share-outline'}
            size={20}
            color={shared ? COLORS.accent : COLORS.textSecondary}
          />
          <Text style={[styles.actionLabel, shared && { color: COLORS.accent }]}>Paylaş</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

export default memo(PostCard, (p, n) =>
  p.post.id === n.post.id &&
  p.post.likeCount === n.post.likeCount &&
  p.post.isLiked === n.post.isLiked &&
  p.post.shareCount === n.post.shareCount &&
  p.post.isSaved === n.post.isSaved
)

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bgCard,
    marginBottom: SPACE.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    gap: SPACE.sm,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  headerMeta: { flex: 1, marginLeft: SPACE.md },
  headerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  displayName: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  username: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
  },
  dotSep: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
  },
  timeText: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
  },
  catBadge: {
    paddingHorizontal: SPACE.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  catText: {
    fontSize: FONT.xs,
    fontWeight: WEIGHT.semibold,
  },
  caption: {
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.sm,
  },
  title: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
    marginBottom: 3,
  },
  description: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  mediaWrapper: {
    position: 'relative',
  },
  media: {
    width: W,
    height: MEDIA_H,
    backgroundColor: COLORS.border,
  },
  bigHeart: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
    paddingBottom: 2,
  },
  countsRight: {
    flexDirection: 'row',
    gap: SPACE.md,
  },
  countText: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.sm,
    paddingVertical: 2,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: SPACE.sm,
  },
  actionLabel: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    fontWeight: WEIGHT.medium,
  },
})
