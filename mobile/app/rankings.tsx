/**
 * rankings.tsx — Aylık sanatçı sıralaması
 * - Kategori seçici (yatay scroll)
 * - Liderlik tablosu: altın/gümüş/bronz madalya + skor
 * - Kullanıcıya tıklayınca profil
 */
import { useState, useCallback, useEffect } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  FlatList, ActivityIndicator, RefreshControl, StatusBar,
} from 'react-native'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { rankingService, RankingEntry } from '../services/ranking.service'
import { ArtCategory, CATEGORIES } from '../types'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../constants/theme'

const MEDALS = ['🥇', '🥈', '🥉']
const RANK_COLORS = [COLORS.gold, '#C0C0C0', '#CD7F32']

export default function RankingsScreen() {
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState<ArtCategory>('RESIM')
  const [rankings, setRankings] = useState<RankingEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadRankings = useCallback(async (cat: ArtCategory) => {
    try {
      const data = await rankingService.getCurrentRankings(cat)
      setRankings(data)
    } catch (err) {
      if (__DEV__) console.error('[RANKINGS]', err)
      setRankings([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  // İlk yükleme + kategori değişince
  const handleCategoryChange = (cat: ArtCategory) => {
    setSelectedCategory(cat)
    setLoading(true)
    loadRankings(cat)
  }

  // Sayfa ilk açıldığında
  useEffect(() => { loadRankings(selectedCategory) }, [])

  const currentDate = new Date()
  const monthNames = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
  ]
  const monthLabel = `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`

  const renderPodium = () => {
    if (rankings.length < 3) return null
    const [first, second, third] = rankings

    return (
      <View style={styles.podium}>
        {/* 2. sıra */}
        <View style={[styles.podiumItem, styles.podiumSecond]}>
          <Image
            source={
              second.user.avatarUrl
                ? { uri: second.user.avatarUrl }
                : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(second.user.displayName)}&background=1A1A2E&color=fff&size=80` }
            }
            style={[styles.podiumAvatar, { borderColor: RANK_COLORS[1] }]}
            contentFit="cover"
          />
          <Text style={styles.podiumMedal}>🥈</Text>
          <Text style={styles.podiumName} numberOfLines={1}>{second.user.displayName}</Text>
          <View style={[styles.podiumBlock, styles.podiumBlock2]}>
            <Text style={styles.podiumRank}>2</Text>
          </View>
        </View>

        {/* 1. sıra */}
        <View style={[styles.podiumItem, styles.podiumFirst]}>
          <View style={styles.crownWrap}>
            <Text style={styles.crown}>👑</Text>
          </View>
          <Image
            source={
              first.user.avatarUrl
                ? { uri: first.user.avatarUrl }
                : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(first.user.displayName)}&background=1A1A2E&color=fff&size=80` }
            }
            style={[styles.podiumAvatarLarge, { borderColor: RANK_COLORS[0] }]}
            contentFit="cover"
          />
          <Text style={styles.podiumMedal}>🥇</Text>
          <Text style={styles.podiumName} numberOfLines={1}>{first.user.displayName}</Text>
          <View style={[styles.podiumBlock, styles.podiumBlock1]}>
            <Text style={styles.podiumRank}>1</Text>
          </View>
        </View>

        {/* 3. sıra */}
        <View style={[styles.podiumItem, styles.podiumThird]}>
          <Image
            source={
              third.user.avatarUrl
                ? { uri: third.user.avatarUrl }
                : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(third.user.displayName)}&background=1A1A2E&color=fff&size=80` }
            }
            style={[styles.podiumAvatar, { borderColor: RANK_COLORS[2] }]}
            contentFit="cover"
          />
          <Text style={styles.podiumMedal}>🥉</Text>
          <Text style={styles.podiumName} numberOfLines={1}>{third.user.displayName}</Text>
          <View style={[styles.podiumBlock, styles.podiumBlock3]}>
            <Text style={styles.podiumRank}>3</Text>
          </View>
        </View>
      </View>
    )
  }

  const renderItem = ({ item }: { item: RankingEntry }) => {
    if (item.rank <= 3) return null // Podium'da gösterildi
    const avatarUri = item.user.avatarUrl
      ? item.user.avatarUrl
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(item.user.displayName)}&background=1A1A2E&color=fff&size=80`

    return (
      <TouchableOpacity
        style={styles.listItem}
        onPress={() => router.push(`/user/${item.user.id}` as any)}
        activeOpacity={0.7}
      >
        <Text style={styles.listRank}>#{item.rank}</Text>
        <Image source={{ uri: avatarUri }} style={styles.listAvatar} contentFit="cover" />
        <View style={styles.listTextWrap}>
          <Text style={styles.listName}>{item.user.displayName}</Text>
          <Text style={styles.listUsername}>@{item.user.username}</Text>
        </View>
        <View style={styles.scoreWrap}>
          <Ionicons name="star" size={12} color={COLORS.gold} />
          <Text style={styles.scoreText}>{item.score.toLocaleString()}</Text>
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
        <View style={styles.headerCenter}>
          <Text style={styles.title}>Sıralamalar</Text>
          <Text style={styles.subtitle}>{monthLabel}</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      {/* Kategori seçici */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
        style={styles.categoryScroll}
        bounces={false}
      >
        {CATEGORIES.map((cat) => {
          const active = cat.value === selectedCategory
          return (
            <TouchableOpacity
              key={cat.value}
              style={[styles.catChip, active && styles.catChipActive]}
              onPress={() => handleCategoryChange(cat.value)}
              activeOpacity={0.7}
            >
              <Text style={styles.catIcon}>{cat.icon}</Text>
              <Text style={[styles.catLabel, active && styles.catLabelActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 60 }} />
      ) : rankings.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🏆</Text>
          <Text style={styles.emptyTitle}>Bu ay henüz sıralama yok</Text>
          <Text style={styles.emptySubtitle}>
            Gönderi paylaş ve beğeni topla — bu kategoride ilk sen ol!
          </Text>
        </View>
      ) : (
        <FlatList
          data={rankings}
          keyExtractor={(item) => item.user.id}
          renderItem={renderItem}
          ListHeaderComponent={renderPodium()}
          contentContainerStyle={styles.flatListContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true)
                loadRankings(selectedCategory)
              }}
              tintColor={COLORS.accent}
              colors={[COLORS.accent]}
            />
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
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: 1,
  },

  // Kategori seçici
  categoryScroll: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  categoryRow: {
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    gap: SPACE.sm,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: {
    backgroundColor: COLORS.accent + '22',
    borderColor: COLORS.accent,
  },
  catIcon: { fontSize: 14 },
  catLabel: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    fontWeight: WEIGHT.medium,
  },
  catLabelActive: {
    color: COLORS.accent,
    fontWeight: WEIGHT.semibold,
  },

  // Podyum
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.xl,
    paddingBottom: SPACE.lg,
    backgroundColor: COLORS.primary,
    gap: SPACE.sm,
  },
  podiumItem: {
    alignItems: 'center',
    flex: 1,
  },
  podiumFirst: {
    marginBottom: SPACE.xl,
  },
  podiumSecond: {},
  podiumThird: {},
  crownWrap: {
    marginBottom: -SPACE.xs,
  },
  crown: {
    fontSize: 22,
  },
  podiumAvatar: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    borderWidth: 2.5,
    backgroundColor: COLORS.border,
  },
  podiumAvatarLarge: {
    width: 70,
    height: 70,
    borderRadius: RADIUS.full,
    borderWidth: 3,
    backgroundColor: COLORS.border,
  },
  podiumMedal: {
    fontSize: 18,
    marginTop: SPACE.xs,
  },
  podiumName: {
    fontSize: FONT.xs,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
    marginTop: 2,
    maxWidth: 90,
    textAlign: 'center',
  },
  podiumBlock: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: RADIUS.sm,
    borderTopRightRadius: RADIUS.sm,
    marginTop: SPACE.sm,
  },
  podiumBlock1: {
    height: 64,
    backgroundColor: COLORS.gold + '33',
    borderWidth: 1,
    borderColor: COLORS.gold + '55',
  },
  podiumBlock2: {
    height: 48,
    backgroundColor: '#C0C0C033',
    borderWidth: 1,
    borderColor: '#C0C0C055',
  },
  podiumBlock3: {
    height: 36,
    backgroundColor: '#CD7F3233',
    borderWidth: 1,
    borderColor: '#CD7F3255',
  },
  podiumRank: {
    fontSize: FONT.xl,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
    opacity: 0.6,
  },

  // Liste
  flatListContent: {
    paddingBottom: SAFE_BOTTOM + SPACE.xl,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: SPACE.md,
  },
  listRank: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.bold,
    color: COLORS.textMuted,
    minWidth: 30,
  },
  listAvatar: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
  },
  listTextWrap: {
    flex: 1,
  },
  listName: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  listUsername: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  scoreWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.gold + '18',
    paddingHorizontal: SPACE.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.gold + '44',
  },
  scoreText: {
    fontSize: FONT.xs,
    fontWeight: WEIGHT.bold,
    color: COLORS.gold,
  },

  // Boş
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: SPACE.xl,
  },
  emptyEmoji: {
    fontSize: 56,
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
})
