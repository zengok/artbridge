import { useState, useCallback, useRef, useMemo } from 'react'
import {
  View, StyleSheet, ActivityIndicator, RefreshControl,
  TouchableOpacity, StatusBar, ScrollView,
} from 'react-native'
import { FlashList, FlashListRef } from '@shopify/flash-list'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { postService } from '../../services/post.service'
import { Post, CATEGORIES, ArtCategory } from '../../types'
import { CommentSheet } from '../../components/CommentSheet'
import PostCardSkeleton from '../../components/PostCardSkeleton'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import ArtCard from '../../components/ui/ArtCard'
import CategoryPill from '../../components/ui/CategoryPill'
import { DisplayTitle } from '../../components/ui/Typography'
import { colors, spacing } from '../../src/theme/tokens'
import { SAFE_BOTTOM } from '../../constants/theme'

// ─── Category color helper ────────────────────────────────────────────────────

const CAT_COLOR: Record<string, string> = {
  MUZIK:    colors.catMusic,
  TIYATRO:  colors.catTheatre,
  RESIM:    colors.catVisual,
  DANS:     colors.catDance,
  EDEBIYAT: colors.catLit,
  FOTOGRAF: colors.catVisual,
  DIGER:    colors.border,
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function FeedScreen() {
  const [posts, setPosts]               = useState<Post[]>([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)
  const [loadingMore, setLoadingMore]   = useState(false)
  const [nextCursor, setNextCursor]     = useState<string | null>(null)
  const [hasMore, setHasMore]           = useState(true)
  const [error, setError]               = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<ArtCategory | null>(null)

  const commentSheetRef = useRef<BottomSheetModal>(null)
  const listRef         = useRef<FlashListRef<Post>>(null)
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null)
  const isFirstFocus    = useRef(true)

  // ── Client-side category filter ──────────────────────────────────────────────
  const filteredPosts = useMemo(() => {
    if (!selectedCategory) return posts
    return posts.filter((p) => p.category === selectedCategory)
  }, [posts, selectedCategory])

  const handleOpenComments = (postId: string) => {
    setSelectedPostId(postId)
    commentSheetRef.current?.present()
  }

  const loadFeed = async (refresh = false) => {
    try {
      if (refresh) { setRefreshing(true) }
      else if (posts.length === 0) { setLoading(true) }
      const result = await postService.getFeed()
      setPosts(result.data)
      setNextCursor(result.nextCursor ?? null)
      setHasMore(result.hasMore)
      setError(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Feed yüklenemedi'
      setError(msg)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const loadMore = async () => {
    if (!hasMore || loadingMore || !nextCursor) return
    try {
      setLoadingMore(true)
      const result = await postService.getFeed(nextCursor)
      setPosts((prev) => [...prev, ...result.data])
      setNextCursor(result.nextCursor ?? null)
      setHasMore(result.hasMore)
    } catch { /* sessizce geç */ } finally {
      setLoadingMore(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false
        loadFeed()
      } else {
        listRef.current?.scrollToOffset({ offset: 0, animated: true })
        loadFeed(true)
      }
    }, [])
  )

  // ── Header ───────────────────────────────────────────────────────────────────

  const Header = (
    <View>
      {/* Top bar */}
      <View style={styles.topBar}>
        <DisplayTitle>ArtBridge</DisplayTitle>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => router.push('/notifications' as never)}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.ink} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => router.push('/messages' as never)}
          >
            <Ionicons name="paper-plane-outline" size={22} color={colors.ink} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Category pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsRow}
        style={styles.pillsScroll}
      >
        <CategoryPill
          label="Tümü"
          active={selectedCategory === null}
          onPress={() => setSelectedCategory(null)}
        />
        {CATEGORIES.map((cat) => (
          <CategoryPill
            key={cat.value}
            label={cat.label}
            active={selectedCategory === cat.value}
            onPress={() => setSelectedCategory(
              selectedCategory === cat.value ? null : cat.value
            )}
          />
        ))}
      </ScrollView>
    </View>
  )

  // ── Error / Loading ──────────────────────────────────────────────────────────

  if (error && posts.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.cream} />
        {Header}
        <ErrorState message={error} onRetry={() => { setError(null); loadFeed() }} />
      </SafeAreaView>
    )
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.cream} />
        {Header}
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </SafeAreaView>
    )
  }

  // ── Main render ──────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.cream} />

      // @ts-ignore - estimatedItemSize type issue
      <FlashList
        ref={listRef}
        data={filteredPosts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ArtCard
            title={item.title}
            authorName={item.user?.displayName ?? ''}
            authorInitials={(item.user?.displayName ?? 'A').charAt(0)}
            categoryLabel={item.category}
            mediaColor={CAT_COLOR[item.category] ?? colors.border}
            likeCount={item.likeCount}
            commentCount={item.commentCount}
            onPress={() => router.push(`/post/${item.id}`)}
            onLike={() => postService.toggleLike(item.id).catch(() => {})}
            onSave={() => postService.toggleSave(item.id).catch(() => {})}
            onComment={() => handleOpenComments(item.id)}
          />
        )}
        estimatedItemSize={320}
        ListHeaderComponent={Header}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadFeed(true)}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <EmptyState
            icon="🎨"
            title="Henüz gönderi yok"
            message="İlk gönderini paylaş ve sanatını dünyayla buluştur!"
            actionLabel="Gönderi Oluştur"
            onAction={() => router.push('/(tabs)/create')}
          />
        }
        ListFooterComponent={
          loadingMore
            ? <View style={styles.footer}><ActivityIndicator color={colors.accent} /></View>
            : null
        }
      />

      <CommentSheet
        ref={commentSheetRef}
        postId={selectedPostId}
        onCommentAdded={() => loadFeed(true)}
      />
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.cream,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillsScroll: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  pillsRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 60 + SAFE_BOTTOM + spacing.lg,
  },
  footer: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
})
