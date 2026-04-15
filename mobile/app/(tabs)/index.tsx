import { useState, useCallback, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { postService } from '../../services/post.service'
import { Post } from '../../types'
import PostCard from '../../components/PostCard'
import { CommentSheet } from '../../components/CommentSheet'
import PostCardSkeleton from '../../components/PostCardSkeleton'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import { COLORS, FONT, WEIGHT, SPACE, SAFE_BOTTOM } from '../../constants/theme'

export default function FeedScreen() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const commentSheetRef = useRef<BottomSheetModal>(null)
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null)

  const handleOpenComments = (postId: string) => {
    setSelectedPostId(postId)
    commentSheetRef.current?.present()
  }

  const loadFeed = async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true)
      } else if (posts.length === 0) {
        setLoading(true)
      }
      const result = await postService.getFeed()
      setPosts(result.data)
      setNextCursor(result.nextCursor)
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
      setNextCursor(result.nextCursor)
      setHasMore(result.hasMore)
    } catch {
      // sessizce geç
    } finally {
      setLoadingMore(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadFeed()
    }, [])
  )

  const Header = (
    <View style={styles.feedHeader}>
      <Text style={styles.logo}>artbridge</Text>
      <View style={styles.headerActions}>
        <TouchableOpacity onPress={() => router.push('/notifications' as any)}>
          <Ionicons name="notifications-outline" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  )

  if (error && posts.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        {Header}
        <ErrorState message={error} onRetry={() => { setError(null); loadFeed() }} />
      </SafeAreaView>
    )
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        {Header}
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onComment={() => handleOpenComments(item.id)}
            onUserPress={(userId) => router.push(`/user/${userId}`)}
          />
        )}
        ListHeaderComponent={Header}
        stickyHeaderIndices={[0]}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        maxToRenderPerBatch={5}
        initialNumToRender={5}
        windowSize={10}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadFeed(true)}
            tintColor={COLORS.accent}
            colors={[COLORS.accent]}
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
          loadingMore ? (
            <View style={styles.footer}>
              <ActivityIndicator color={COLORS.accent} />
            </View>
          ) : null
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  feedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  logo: {
    fontSize: FONT.xxl,
    fontWeight: WEIGHT.heavy,
    color: COLORS.accent,
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  listContent: {
    paddingBottom: 60 + SAFE_BOTTOM + SPACE.lg,
    flexGrow: 1,
  },
  footer: {
    paddingVertical: SPACE.xl,
    alignItems: 'center',
  },
})
