/**
 * explore.tsx — Keşfet & Reels
 * Üstte "Keşfet | Reels" segmented control.
 * - Keşfet: grid fotoğraf taraması + arama + kategori filtreleme
 * - Reels: tam ekran dikey video akışı (TikTok stili)
 */
import { useState, useCallback, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions, StatusBar, TextInput, ActivityIndicator,
} from 'react-native'
import { FlashList, FlashListRef, ViewToken } from '@shopify/flash-list'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { postService } from '../../services/post.service'
import { Post, CATEGORIES, ArtCategory } from '../../types'
import ReelItem from '../../components/ReelItem'
import { colors, spacing, radius, typography } from '../../src/theme/tokens'
import { SAFE_BOTTOM } from '../../constants/theme'
import { SectionTitle, Label, Caption } from '../../components/ui/Typography'
import CategoryPill from '../../components/ui/CategoryPill'

const { width: W, height: H } = Dimensions.get('window')
const GAP = 2
const GRID_SIZE = (W - GAP) / 2
const REEL_H = H
const SEARCH_DEBOUNCE_MS = 400

type ExploreTab = 'explore' | 'reels'

function GridSkeleton() {
  return (
    <View style={styles.grid}>
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={i} style={[styles.gridItem, { backgroundColor: colors.border, opacity: 0.6 }]} />
      ))}
    </View>
  )
}

function ReelsPlaceholder({ loading }: { loading: boolean }) {
  if (loading) {
    return (
      <View style={styles.reelsCenter}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    )
  }
  return (
    <View style={styles.reelsCenter}>
      <Ionicons name="videocam-outline" size={52} color={colors.muted} />
      <Text style={styles.reelsEmptyText}>Henüz paylaşılan Reel yok</Text>
      <Text style={styles.reelsEmptyHint}>Gönderi oluştururken "Reels" seçeneğini seç</Text>
    </View>
  )
}

export default function ExploreScreen() {
  // ── Keşfet state ──────────────────────────────────────────────────────────
  const [posts, setPosts]               = useState<Post[]>([])
  const [loading, setLoading]           = useState(true)
  const [loadingMore, setLoadingMore]   = useState(false)
  const [nextCursor, setNextCursor]     = useState<string | null>(null)
  const [hasMore, setHasMore]           = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<ArtCategory | null>(null)
  const [sortByLikes, setSortByLikes]   = useState(true)
  const [searchQuery, setSearchQuery]   = useState('')
  const [isSearchMode, setIsSearchMode] = useState(false)

  // ── Reels state ──────────────────────────────────────────────────────────
  const [reels, setReels]                 = useState<Post[]>([])
  const [reelsLoading, setReelsLoading]   = useState(false)
  const [reelsNextCursor, setReelsNextCursor] = useState<string | null>(null)
  const [reelsHasMore, setReelsHasMore]   = useState(true)
  const [activeReelIndex, setActiveReelIndex] = useState(0)

  const [activeTab, setActiveTab] = useState<ExploreTab>('explore')

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reelsListRef  = useRef<FlashListRef<Post>>(null)

  // ── Data loading (unchanged) ──────────────────────────────────────────────
  const loadPosts = async (category?: ArtCategory | null, cursor?: string) => {
    try {
      if (!cursor) setLoading(true)
      const result = await postService.getExplore(category ?? undefined, cursor)
      if (cursor) { setPosts((prev) => [...prev, ...result.data]) }
      else { setPosts(result.data) }
      setNextCursor(result.nextCursor ?? null)
      setHasMore(result.hasMore)
    } catch (error) {
      if (__DEV__) console.error('[EXPLORE]', error)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  const searchPosts = async (q: string, category?: ArtCategory | null) => {
    if (q.trim().length < 2) { setIsSearchMode(false); loadPosts(category); return }
    try {
      setLoading(true); setIsSearchMode(true)
      const result = await postService.searchPosts(q.trim(), category ?? undefined)
      setPosts(result.items ?? result.data ?? [])
      setNextCursor(result.nextCursor ?? null)
      setHasMore(result.hasMore)
    } catch (err) {
      if (__DEV__) console.error('[SEARCH POSTS]', err)
    } finally { setLoading(false) }
  }

  const loadReels = async (cursor?: string) => {
    try {
      if (!cursor) setReelsLoading(true)
      const result = await postService.getReels(cursor)
      if (cursor) { setReels((prev) => [...prev, ...result.data]) }
      else { setReels(result.data) }
      setReelsNextCursor(result.nextCursor ?? null)
      setReelsHasMore(result.hasMore)
    } catch (err) {
      if (__DEV__) console.error('[REELS]', err)
    } finally { setReelsLoading(false) }
  }

  useFocusEffect(
    useCallback(() => {
      if (!isSearchMode) loadPosts(selectedCategory)
      if (reels.length === 0) loadReels()
    }, [selectedCategory])
  )

  const handleTabChange = (tab: ExploreTab) => {
    setActiveTab(tab)
    if (tab === 'reels' && reels.length === 0) loadReels()
  }

  const handleCategorySelect = (cat: ArtCategory | null) => {
    setSelectedCategory(cat)
    setPosts([]); setNextCursor(null)
    if (searchQuery.trim().length >= 2) { searchPosts(searchQuery, cat) }
    else { setIsSearchMode(false); loadPosts(cat) }
  }

  const handleSearchChange = (text: string) => {
    setSearchQuery(text)
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => searchPosts(text, selectedCategory), SEARCH_DEBOUNCE_MS)
  }

  const handleClearSearch = () => {
    setSearchQuery(''); setIsSearchMode(false)
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    loadPosts(selectedCategory)
  }

  const loadMoreExplore = async () => {
    if (!hasMore || loadingMore || !nextCursor || isSearchMode) return
    setLoadingMore(true)
    await loadPosts(selectedCategory, nextCursor)
  }

  const loadMoreReels = async () => {
    if (!reelsHasMore || !reelsNextCursor) return
    await loadReels(reelsNextCursor)
  }

  const onReelViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<Post>[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setActiveReelIndex(viewableItems[0].index)
      }
    }, []
  )

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView
      style={[styles.container, activeTab === 'reels' && { backgroundColor: '#000' }]}
      edges={['top']}
    >
      <StatusBar
        barStyle={activeTab === 'reels' ? 'light-content' : 'dark-content'}
        backgroundColor={activeTab === 'reels' ? '#000' : colors.cream}
      />

      {/* Segment control */}
      <View style={[styles.segmentBar, activeTab === 'reels' && styles.segmentBarDark]}>
        <TouchableOpacity
          style={[styles.segBtn, activeTab === 'explore' && styles.segBtnActive]}
          onPress={() => handleTabChange('explore')}
        >
          <Ionicons
            name="compass-outline" size={16}
            color={activeTab === 'explore' ? colors.accent : colors.muted}
          />
          <Text style={[styles.segText, activeTab === 'explore' && styles.segTextActive]}>
            Keşfet
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segBtn, activeTab === 'reels' && styles.segBtnActive]}
          onPress={() => handleTabChange('reels')}
        >
          <Ionicons
            name="play-circle-outline" size={16}
            color={activeTab === 'reels' ? colors.accent : colors.muted}
          />
          <Text style={[styles.segText, activeTab === 'reels' && styles.segTextActive]}>
            Reels
          </Text>
        </TouchableOpacity>

        <View style={styles.segRight}>
          {activeTab === 'explore' && (
            <TouchableOpacity
              style={[styles.iconBtn, sortByLikes && { borderColor: colors.gold, backgroundColor: colors.goldLight }]}
              onPress={() => setSortByLikes((v) => !v)}
            >
              <Ionicons name="podium-outline" size={16} color={sortByLikes ? colors.gold : colors.muted} />
            </TouchableOpacity>
          )}
            <TouchableOpacity
              style={[styles.iconBtn, { borderColor: colors.gold + '55', backgroundColor: colors.goldLight }]}
              onPress={() => router.push('/rankings' as never)}
            >
            <Ionicons name="trophy-outline" size={16} color={colors.gold} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Reels mode */}
      {activeTab === 'reels' && (
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {reelsLoading && reels.length === 0 ? (
            <ReelsPlaceholder loading />
          ) : reels.length === 0 ? (
            <ReelsPlaceholder loading={false} />
          ) : (
            // @ts-ignore - estimatedItemSize type issue
            <FlashList
              ref={reelsListRef}
              data={reels}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <ReelItem reel={item} isActive={index === activeReelIndex} />
              )}
              estimatedItemSize={REEL_H}
              pagingEnabled
              showsVerticalScrollIndicator={false}
              onViewableItemsChanged={onReelViewableItemsChanged}
              viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
              onEndReached={loadMoreReels}
              onEndReachedThreshold={0.5}
            />
          )}
        </View>
      )}

      {/* Explore mode */}
      {activeTab === 'explore' && (
        <>
          {/* Header */}
          <View style={styles.exploreHeader}>
            <SectionTitle>Keşfet</SectionTitle>
          </View>

          {/* Search */}
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={17} color={colors.muted} style={{ marginRight: spacing.sm }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Sanat eseri, sanatçı ara..."
              placeholderTextColor={colors.muted}
              value={searchQuery}
              onChangeText={handleSearchChange}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={handleClearSearch} hitSlop={8}>
                <Ionicons name="close-circle" size={17} color={colors.muted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Label + Category chips */}
          <Label style={styles.featuredLabel}>Öne Çıkanlar</Label>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsContent}
            style={styles.chipsScroll}
          >
            <CategoryPill
              label="Tümü"
              active={selectedCategory === null}
              onPress={() => handleCategorySelect(null)}
            />
            {CATEGORIES.map((cat) => (
              <CategoryPill
                key={cat.value}
                label={cat.label}
                active={selectedCategory === cat.value}
                onPress={() => handleCategorySelect(
                  selectedCategory === cat.value ? null : cat.value
                )}
              />
            ))}
          </ScrollView>

          {/* Grid */}
          {loading ? (
            <ScrollView><GridSkeleton /></ScrollView>
          ) : posts.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={48} color={colors.muted} />
              <Caption>
                {isSearchMode ? 'Arama sonucu bulunamadı' : 'Bu kategoride gönderi yok'}
              </Caption>
            </View>
          ) : (
            // @ts-ignore - estimatedItemSize type issue
            <FlashList
              data={posts}
              keyExtractor={(item) => item.id}
              numColumns={2}
              estimatedItemSize={GRID_SIZE}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              onEndReached={loadMoreExplore}
              onEndReachedThreshold={0.4}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.gridItem}
                  onPress={() => router.push(`/post/${item.id}`)}
                  activeOpacity={0.85}
                >
                  <Image
                    source={{ uri: item.thumbnailUrl || (item.mediaUrls?.[0] ?? '') }}
                    style={styles.gridThumb}
                    contentFit="cover"
                    transition={200}
                  />
                  {(item as Record<string, unknown>).contentType === 'REEL' && (
                    <View style={styles.reelBadge}>
                      <Ionicons name="play" size={10} color="#fff" />
                    </View>
                  )}
                  <View style={styles.gridOverlay}>
                    <Ionicons name="heart" size={11} color={colors.accent} />
                    <Text style={styles.gridLikes}>{item.likeCount}</Text>
                  </View>
                </TouchableOpacity>
              )}
              ListFooterComponent={
                loadingMore
                  ? <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
                      <ActivityIndicator color={colors.accent} size="small" />
                    </View>
                  : null
              }
            />
          )}
        </>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  // Segment
  segmentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
    gap: spacing.sm,
  },
  segmentBarDark: {
    backgroundColor: 'rgba(0,0,0,0.85)',
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  segBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segBtnActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  segText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.muted,
  },
  segTextActive: {
    color: colors.accent,
  },
  segRight: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconBtn: {
    padding: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  // Explore header
  exploreHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  // Search
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.ink,
  },
  featuredLabel: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  chipsScroll: {
    maxHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  chipsContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 60 + SAFE_BOTTOM,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  gridItem: {
    flex: 1,
    height: GRID_SIZE,
    backgroundColor: colors.border,
    margin: GAP / 2,
  },
  gridThumb: { width: '100%', height: '100%' },
  reelBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: radius.pill,
    padding: 4,
  },
  gridOverlay: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  gridLikes: {
    fontFamily: typography.sansMedium,
    fontSize: 10,
    color: '#fff',
  },
  // Reels
  reelsCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: '#000',
  },
  reelsEmptyText: {
    fontFamily: typography.sansMedium,
    fontSize: 16,
    color: '#fff',
  },
  reelsEmptyHint: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: 80,
  },
})

