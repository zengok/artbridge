import { memo, useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Dimensions, Pressable,
} from 'react-native'
import { Image } from 'expo-image'
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withSequence,
} from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { postService } from '../services/post.service'
import { Post, CATEGORIES } from '../types'
import { formatRelativeTime } from '../utils/time'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../constants/theme'

const { width: W } = Dimensions.get('window')
const MEDIA_H = W * 1.1   // Dikey oran — Instagram gibi

interface PostCardProps {
  post: Post
  onComment?: () => void
  onUserPress?: (userId: string) => void
}

function PostCard({ post, onComment, onUserPress }: PostCardProps) {
  const [liked, setLiked] = useState(post.isLiked ?? false)
  const [likeCount, setLikeCount] = useState(post.likeCount)
  const heartScale = useSharedValue(1)

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }))

  const handleLike = async () => {
    const next = !liked
    setLiked(next)
    setLikeCount((c) => (next ? c + 1 : c - 1))
    heartScale.value = withSequence(withSpring(1.4, { damping: 3 }), withSpring(1))
    try {
      const res = await postService.toggleLike(post.id)
      setLiked(res.liked)
      setLikeCount(res.likeCount)
    } catch {
      setLiked(!next)
      setLikeCount((c) => (next ? c - 1 : c + 1))
    }
  }

  const cat = CATEGORIES.find((c) => c.value === post.category)
  const catColor = (COLORS[post.category as keyof typeof COLORS] as string) ?? COLORS.textMuted

  return (
    <View style={styles.card}>
      {/* ── Header ── */}
      <TouchableOpacity
        style={styles.header}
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
          <Text style={styles.username}>@{post.user.username}</Text>
        </View>
        <View style={[styles.catBadge, { backgroundColor: catColor + '22', borderColor: catColor + '55' }]}>
          <Text style={[styles.catText, { color: catColor }]}>
            {cat?.icon}  {cat?.label}
          </Text>
        </View>
      </TouchableOpacity>

      {/* ── Media ── */}
      <Pressable onPress={() => router.push(`/post/${post.id}`)}>
        <Image
          source={{ uri: post.mediaUrls?.[0] || post.thumbnailUrl || '' }}
          style={styles.media}
          contentFit="cover"
          transition={300}
          placeholder={{ blurhash: 'LGF5?xYk^6#M@-5c,1Ex@@or[Q6.' }}
        />
      </Pressable>

      {/* ── Actions ── */}
      <View style={styles.actions}>
        <View style={styles.actionsLeft}>
          <TouchableOpacity onPress={handleLike} style={styles.actionBtn}>
            <Animated.View style={heartStyle}>
              <Ionicons
                name={liked ? 'heart' : 'heart-outline'}
                size={26}
                color={liked ? COLORS.accent : COLORS.textSecondary}
              />
            </Animated.View>
            <Text style={[styles.actionCount, liked && { color: COLORS.accent }]}>
              {likeCount}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onComment} style={styles.actionBtn}>
            <Ionicons name="chatbubble-outline" size={24} color={COLORS.textSecondary} />
            <Text style={styles.actionCount}>{post.commentCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn}>
            <Ionicons name="paper-plane-outline" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity>
          <Ionicons name="bookmark-outline" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* ── Caption ── */}
      <View style={styles.caption}>
        <Text style={styles.title} numberOfLines={2}>{post.title}</Text>
        {post.description ? (
          <Text style={styles.description} numberOfLines={2}>{post.description}</Text>
        ) : null}
        <Text style={styles.time}>{formatRelativeTime(post.createdAt)}</Text>
      </View>
    </View>
  )
}

export default memo(PostCard, (p, n) =>
  p.post.id === n.post.id &&
  p.post.likeCount === n.post.likeCount &&
  p.post.isLiked === n.post.isLiked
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
  displayName: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  username: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    marginTop: 1,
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
  media: {
    width: W,
    height: MEDIA_H,
    backgroundColor: COLORS.border,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.md,
    paddingBottom: SPACE.sm,
  },
  actionsLeft: { flexDirection: 'row', gap: SPACE.lg },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionCount: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    fontWeight: WEIGHT.medium,
  },
  caption: {
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.lg,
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
  time: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: SPACE.xs,
  },
})
