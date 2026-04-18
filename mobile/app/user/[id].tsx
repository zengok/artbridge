import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Dimensions, Alert, StatusBar,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useUserProfile, useInfiniteUserPosts, useFollow, useUnfollow } from '../../hooks/useUser'
import { ArtCategory, CATEGORIES } from '../../types'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

const { width } = Dimensions.get('window')
const GAP = 2
const GRID_SIZE = (width - GAP * 2) / 3

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()

  const { data: profile, isLoading: profileLoading } = useUserProfile(id as string, !!id)
  const { data: postsData, isLoading: postsLoading } = useInfiniteUserPosts(id as string)

  const followMutation = useFollow()
  const unfollowMutation = useUnfollow()

  const posts = postsData?.pages.flatMap((p) => p.data) ?? []

  const handleFollowPress = () => {
    if (!profile) return
    if (profile.isFollowing) {
      Alert.alert(
        'Emin misin?',
        `${profile.displayName} kişisini takipten çıkmak istediğine emin misin?`,
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Takibi Bırak', style: 'destructive', onPress: () => unfollowMutation.mutate(profile.id) },
        ]
      )
    } else {
      followMutation.mutate(profile.id)
    }
  }

  if (profileLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        <ActivityIndicator size="large" color={COLORS.accent} style={{ marginTop: 80 }} />
      </SafeAreaView>
    )
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        <View style={styles.errorState}>
          <Ionicons name="person-outline" size={52} color={COLORS.textMuted} />
          <Text style={styles.errorText}>Profil bulunamadı</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => router.back()}>
            <Text style={styles.retryText}>Geri Dön</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const postCount = profile.stats?.postCount ?? profile.postCount ?? 0
  const followerCount = profile.stats?.followerCount ?? profile.followerCount ?? 0
  const followingCount = profile.stats?.followingCount ?? profile.followingCount ?? 0

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>@{profile.username}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Profile section */}
        <View style={styles.profileSection}>
          <View style={styles.topRow}>
            <Image
              source={
                profile.avatarUrl
                  ? { uri: profile.avatarUrl }
                  : { uri: `https://ui-avatars.com/api/?name=${profile.displayName}&background=1A1A2E&color=fff&size=180` }
              }
              style={styles.avatar}
              contentFit="cover"
              transition={200}
            />
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{postCount}</Text>
                <Text style={styles.statLabel}>Gönderi</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{followerCount}</Text>
                <Text style={styles.statLabel}>Takipçi</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{followingCount}</Text>
                <Text style={styles.statLabel}>Takip</Text>
              </View>
            </View>
          </View>

          <Text style={styles.displayName}>{profile.displayName}</Text>
          {profile.bio ? (
            <Text style={styles.bio}>{profile.bio}</Text>
          ) : null}

          {/* Art categories */}
          {profile.artCategories && profile.artCategories.length > 0 && (
            <View style={styles.chips}>
              {profile.artCategories.map((cat: ArtCategory) => {
                const found = CATEGORIES.find((c) => c.value === cat)
                const color = (COLORS[cat as keyof typeof COLORS] as string) ?? COLORS.textMuted
                return (
                  <View key={cat} style={[styles.chip, { backgroundColor: color + '22', borderColor: color + '55' }]}>
                    <Text style={styles.chipIcon}>{found?.icon}</Text>
                    <Text style={[styles.chipLabel, { color }]}>{found?.label ?? cat}</Text>
                  </View>
                )
              })}
            </View>
          )}

          {/* Follow + Mesaj butonu satırı */}
          {!profile.isOwnProfile && (
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.followBtn, profile.isFollowing && styles.followBtnActive]}
                onPress={handleFollowPress}
                disabled={followMutation.isPending || unfollowMutation.isPending}
                activeOpacity={0.75}
              >
                {(followMutation.isPending || unfollowMutation.isPending) ? (
                  <ActivityIndicator size="small" color={profile.isFollowing ? COLORS.textPrimary : COLORS.textOnAccent} />
                ) : (
                  <>
                    <Ionicons
                      name={profile.isFollowing ? 'checkmark' : 'person-add-outline'}
                      size={16}
                      color={profile.isFollowing ? COLORS.textPrimary : COLORS.textOnAccent}
                    />
                    <Text style={[styles.followBtnText, profile.isFollowing && styles.followBtnTextActive]}>
                      {profile.isFollowing ? 'Takip Ediliyor' : 'Takip Et'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {/* DM — sohbet başlat */}
              <TouchableOpacity
                style={styles.msgBtn}
                onPress={async () => {
                  try {
                    const api = (await import('../../services/api')).default
                    const res = await api.post('/messages/conversations', { otherUserId: profile.id })
                    const convId = res.data?.data?.conversation?.id ?? res.data?.data?.id
                    if (convId) router.push(`/conversation/${convId}` as any)
                  } catch (err) {
                    if (__DEV__) console.error('[DM]', err)
                  }
                }}
                activeOpacity={0.75}
              >
                <Ionicons name="paper-plane-outline" size={16} color={COLORS.textPrimary} />
                <Text style={styles.msgBtnText}>Mesaj</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Grid divider */}
        <View style={styles.gridDivider}>
          <Ionicons name="grid-outline" size={18} color={COLORS.accent} />
        </View>

        {/* Posts grid */}
        {postsLoading ? (
          <ActivityIndicator color={COLORS.accent} style={{ marginTop: SPACE.xl }} />
        ) : posts.length > 0 ? (
          <View style={styles.grid}>
            {posts.map((post) => (
              <TouchableOpacity
                key={post.id}
                style={styles.gridItem}
                onPress={() => router.push(`/post/${post.id}`)}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: post.thumbnailUrl || post.mediaUrls?.[0] }}
                  style={styles.gridThumb}
                  contentFit="cover"
                  transition={150}
                />
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyGrid}>
            <Ionicons name="images-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>Henüz gönderi yok</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    paddingBottom: 60 + SAFE_BOTTOM,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  headerTitle: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  errorState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.md,
  },
  errorText: {
    fontSize: FONT.md,
    color: COLORS.textMuted,
  },
  retryBtn: {
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
  },
  retryText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textOnAccent,
  },

  // Profile
  profileSection: {
    padding: SPACE.lg,
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACE.md,
    gap: SPACE.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.border,
  },
  statsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: { alignItems: 'center' },
  statNumber: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: FONT.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.border,
  },
  displayName: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
    marginBottom: SPACE.xs,
  },
  bio: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: SPACE.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.sm,
    marginBottom: SPACE.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipIcon: { fontSize: 12 },
  chipLabel: { fontSize: FONT.xs, fontWeight: WEIGHT.semibold },
  actionRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
    marginTop: SPACE.md,
  },
  followBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent,
  },
  followBtnActive: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  followBtnText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textOnAccent,
  },
  followBtnTextActive: {
    color: COLORS.textPrimary,
  },
  msgBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'transparent',
  },
  msgBtnText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },

  // Grid
  gridDivider: {
    alignItems: 'center',
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  gridItem: {
    width: GRID_SIZE,
    height: GRID_SIZE,
  },
  gridThumb: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.border,
  },
  emptyGrid: {
    alignItems: 'center',
    paddingVertical: SPACE.xxxl,
    gap: SPACE.md,
  },
  emptyText: {
    fontSize: FONT.md,
    color: COLORS.textMuted,
  },
})
