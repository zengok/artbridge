import { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ScrollView, Dimensions, StatusBar, TextInput,
} from 'react-native'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { postService } from '../../services/post.service'
import { Post, CATEGORIES, ArtCategory } from '../../types'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

const { width: W } = Dimensions.get('window')
const GAP = 2
const GRID_SIZE = (W - GAP) / 2

// Skeleton placeholder
function GridSkeleton() {
  return (
    <View style={styles.grid}>
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={i} style={[styles.gridItem, styles.skeleton]} />
      ))}
    </View>
  )
}

export default function ExploreScreen() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<ArtCategory | null>(null)
  const [sortByRanking, setSortByRanking] = useState(false)

  const loadPosts = async (category?: ArtCategory | null) => {
    try {
      setLoading(true)
      const result = await postService.getExplore(category ?? undefined)
      setPosts(result.data)
    } catch (error) {
      console.error('[EXPLORE]', error)
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadPosts(selectedCategory)
    }, [selectedCategory])
  )

  const handleCategorySelect = (cat: ArtCategory | null) => {
    setSelectedCategory(cat)
  }

  const catColor = (value: string) =>
    (COLORS[value as keyof typeof COLORS] as string) ?? COLORS.textMuted

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Keşfet</Text>
        <TouchableOpacity
          style={[styles.rankingBtn, sortByRanking && styles.rankingBtnActive]}
          onPress={() => setSortByRanking((v) => !v)}
          activeOpacity={0.75}
        >
          <Ionicons
            name="podium-outline"
            size={18}
            color={sortByRanking ? COLORS.gold : COLORS.textSecondary}
          />
          <Text style={[styles.rankingText, sortByRanking && styles.rankingTextActive]}>
            Sıralama
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search bar (görsel) */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={17} color={COLORS.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Sanat eseri, sanatçı ara..."
          placeholderTextColor={COLORS.textMuted}
          editable={false}
          pointerEvents="none"
        />
      </View>

      {/* Category chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContent}
        style={styles.chipsScroll}
      >
        <TouchableOpacity
          style={[styles.chip, !selectedCategory && styles.chipAllActive]}
          onPress={() => handleCategorySelect(null)}
        >
          <Text style={[styles.chipText, !selectedCategory && styles.chipTextActive]}>
            Tümü
          </Text>
        </TouchableOpacity>

        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.value
          const color = catColor(cat.value)
          return (
            <TouchableOpacity
              key={cat.value}
              style={[
                styles.chip,
                active && { backgroundColor: color + '22', borderColor: color },
              ]}
              onPress={() => handleCategorySelect(cat.value)}
            >
              <Text style={styles.chipIcon}>{cat.icon}</Text>
              <Text style={[styles.chipText, active && { color, fontWeight: WEIGHT.semibold }]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {/* Grid */}
      {loading ? (
        <ScrollView>
          <GridSkeleton />
        </ScrollView>
      ) : posts.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="search-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>Bu kategoride gönderi yok</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={5}
          initialNumToRender={6}
          windowSize={8}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.gridItem}
              onPress={() => router.push(`/post/${item.id}`)}
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: item.thumbnailUrl || item.mediaUrls?.[0] }}
                style={styles.gridThumb}
                contentFit="cover"
                transition={200}
              />
              <View style={styles.gridOverlay}>
                <Ionicons name="heart" size={11} color={COLORS.accent} />
                <Text style={styles.gridLikes}>{item.likeCount}</Text>
              </View>
            </TouchableOpacity>
          )}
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

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
  },
  headerTitle: {
    fontSize: FONT.xxl,
    fontWeight: WEIGHT.heavy,
    color: COLORS.textPrimary,
  },
  rankingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs + 2,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rankingBtnActive: {
    borderColor: COLORS.gold,
    backgroundColor: COLORS.gold + '18',
  },
  rankingText: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    fontWeight: WEIGHT.medium,
  },
  rankingTextActive: {
    color: COLORS.gold,
    fontWeight: WEIGHT.semibold,
  },

  // Search
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACE.lg,
    marginBottom: SPACE.md,
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACE.md,
    height: 40,
  },
  searchIcon: {
    marginRight: SPACE.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT.sm,
    color: COLORS.textPrimary,
  },

  // Chips
  chipsScroll: {
    maxHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  chipsContent: {
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    gap: SPACE.sm,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
  },
  chipAllActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  chipIcon: {
    fontSize: 13,
  },
  chipText: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    fontWeight: WEIGHT.medium,
  },
  chipTextActive: {
    color: COLORS.textOnAccent,
    fontWeight: WEIGHT.semibold,
  },

  // Grid
  listContent: {
    paddingBottom: 60 + SAFE_BOTTOM,
  },
  row: {
    gap: GAP,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  gridItem: {
    width: GRID_SIZE,
    height: GRID_SIZE,
    backgroundColor: COLORS.border,
  },
  gridThumb: {
    width: '100%',
    height: '100%',
  },
  gridOverlay: {
    position: 'absolute',
    bottom: SPACE.sm,
    left: SPACE.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.bgOverlay,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  gridLikes: {
    fontSize: FONT.xs,
    color: COLORS.textPrimary,
    fontWeight: WEIGHT.semibold,
  },

  // Skeleton
  skeleton: {
    backgroundColor: COLORS.bgCard,
    opacity: 0.6,
  },

  // Empty
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.md,
  },
  emptyText: {
    fontSize: FONT.md,
    color: COLORS.textMuted,
  },
})
