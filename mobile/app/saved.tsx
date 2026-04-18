/**
 * saved.tsx — Kaydedilen gönderiler ekranı
 * - 3 sütunlu grid (profile ile aynı görünüm)
 * - Kaydı kaldır (uzun basış)
 * - Sonsuz scroll / load more
 */
import { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  ActivityIndicator, RefreshControl, Dimensions, StatusBar, Alert,
} from 'react-native'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { postService } from '../services/post.service'
import { Post } from '../types'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../constants/theme'

const { width } = Dimensions.get('window')
const GAP = 2
const GRID_SIZE = (width - GAP * 2) / 3

export default function SavedPostsScreen() {
  const router = useRouter()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)

  const loadSaved = async (cursor?: string) => {
    try {
      if (!cursor) {
        if (!refreshing) setLoading(true)
      } else {
        setLoadingMore(true)
      }

      const res = await postService.getSavedPosts(cursor)
      const items: Post[] = res.data ?? []
      const nc: string | null = res.nextCursor ?? null
      const hm: boolean = res.hasMore ?? false

      if (cursor) {
        setPosts((prev) => [...prev, ...items])
      } else {
        setPosts(items)
      }
      setNextCursor(nc)
      setHasMore(hm)
    } catch (err) {
      if (__DEV__) console.error('[SAVED]', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
      setLoadingMore(false)
    }
  }

  useFocusEffect(useCallback(() => { loadSaved() }, []))

  const handleLongPress = (post: Post) => {
    Alert.alert('Kaydı Kaldır', `"${post.title || 'Bu gönderi'}" kaydedilenlerden çıkarılsın mı?`, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Kaldır', style: 'destructive', onPress: async () => {
          try {
            await postService.toggleSave(post.id)
            setPosts((prev) => prev.filter((p) => p.id !== post.id))
          } catch (err) {
            if (__DEV__) console.error('[UNSAVE]', err)
          }
        },
      },
    ])
  }

  const renderItem = ({ item, index }: { item: Post; index: number }) => {
    const isLastInRow = (index + 1) % 3 === 0
    return (
      <TouchableOpacity
        style={[styles.gridItem, !isLastInRow && styles.gridItemGap]}
        onPress={() => router.push(`/post/${item.id}` as any)}
        onLongPress={() => handleLongPress(item)}
        delayLongPress={500}
        activeOpacity={0.85}
      >
        <Image
          source={{ uri: item.thumbnailUrl || item.mediaUrls?.[0] }}
          style={styles.gridThumb}
          contentFit="cover"
          transition={150}
        />
        {/* Video badge */}
        {item.contentType === 'REEL' && (
          <View style={styles.videoBadge}>
            <Ionicons name="play" size={10} color="#fff" />
          </View>
        )}
        {/* Saved bookmark icon */}
        <View style={styles.savedBadge}>
          <Ionicons name="bookmark" size={10} color={COLORS.accent} />
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Kaydedilenler</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{posts.length}</Text>
        </View>
      </View>

      {/* Açıklama */}
      <View style={styles.hint}>
        <Ionicons name="information-circle-outline" size={14} color={COLORS.textMuted} />
        <Text style={styles.hintText}>Kaydı kaldırmak için görsele uzun bas</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 60 }} />
      ) : posts.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="bookmark-outline" size={56} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>Kayıtlı gönderin yok</Text>
          <Text style={styles.emptySubtitle}>
            Bir gönderinin altındaki kaydet ikonuna basarak burada saklayabilirsin
          </Text>
          <TouchableOpacity style={styles.exploreBtn} onPress={() => router.push('/(tabs)/explore' as any)}>
            <Text style={styles.exploreBtnText}>Keşfet</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={3}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadSaved() }}
              tintColor={COLORS.accent}
              colors={[COLORS.accent]}
            />
          }
          onEndReached={() => {
            if (hasMore && !loadingMore && nextCursor) loadSaved(nextCursor)
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={COLORS.accent} style={{ marginVertical: SPACE.lg }} />
            ) : null
          }
        />
      )}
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
    flex: 1,
    fontSize: FONT.xl,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  countBadge: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  countText: {
    fontSize: FONT.xs,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textSecondary,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    backgroundColor: COLORS.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  hintText: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
  },
  listContent: {
    paddingBottom: SAFE_BOTTOM + SPACE.xl,
  },
  row: {
    gap: GAP,
    marginBottom: GAP,
  },
  gridItem: {
    width: GRID_SIZE,
    height: GRID_SIZE,
    position: 'relative',
  },
  gridItemGap: {
    marginRight: GAP,
  },
  gridThumb: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.border,
  },
  videoBadge: {
    position: 'absolute',
    top: SPACE.xs,
    left: SPACE.xs,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: RADIUS.sm,
    padding: 3,
  },
  savedBadge: {
    position: 'absolute',
    top: SPACE.xs,
    right: SPACE.xs,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: RADIUS.sm,
    padding: 3,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: SPACE.xxxl,
  },
  emptyTitle: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  exploreBtn: {
    marginTop: SPACE.sm,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
  },
  exploreBtnText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: '#fff',
  },
})
