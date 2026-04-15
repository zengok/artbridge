import { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl, Dimensions, StatusBar,
} from 'react-native'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { userService } from '../../services/user.service'
import { useAuthStore } from '../../store/authStore'
import { UserProfile, Post } from '../../types'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

const { width } = Dimensions.get('window')
const GRID_GAP = 2
const GRID_SIZE = (width - GRID_GAP * 2) / 3

export default function ProfileScreen() {
  const { logout } = useAuthStore()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadProfile = async () => {
    try {
      const profileData: UserProfile = await userService.getMyProfile()
      setProfile(profileData)
      const postsData = await userService.getUserPosts(profileData.id)
      setPosts(postsData.data || [])
    } catch (error) {
      console.error('[PROFILE] Error:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useFocusEffect(useCallback(() => { loadProfile() }, []))

  const handleLogout = async () => {
    await logout()
    router.replace('/(auth)/login')
  }

  const postCount = profile?.stats?.postCount ?? profile?.postCount ?? 0
  const followerCount = profile?.stats?.followerCount ?? profile?.followerCount ?? 0
  const followingCount = profile?.stats?.followingCount ?? profile?.followingCount ?? 0

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        <ActivityIndicator size="large" color={COLORS.accent} style={{ marginTop: 100 }} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>@{profile?.username}</Text>
        <TouchableOpacity onPress={() => router.push('/settings' as any)}>
          <Ionicons name="settings-outline" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadProfile() }}
            tintColor={COLORS.accent}
            colors={[COLORS.accent]}
          />
        }
      >
        {/* Profile header */}
        <View style={styles.profileHeader}>
          {/* Avatar */}
          <TouchableOpacity
            onPress={() => router.push('/edit-profile' as any)}
            activeOpacity={0.85}
          >
            <Image
              source={
                profile?.avatarUrl
                  ? { uri: profile.avatarUrl }
                  : { uri: `https://ui-avatars.com/api/?name=${profile?.displayName}&background=1A1A2E&color=fff&size=180` }
              }
              style={styles.avatar}
              contentFit="cover"
              transition={200}
            />
            <View style={styles.avatarEditBadge}>
              <Ionicons name="camera" size={12} color={COLORS.textOnAccent} />
            </View>
          </TouchableOpacity>

          {/* Name + bio */}
          <Text style={styles.displayName}>{profile?.displayName}</Text>
          {profile?.bio ? (
            <Text style={styles.bio}>{profile.bio}</Text>
          ) : null}

          {/* Stats */}
          <View style={styles.stats}>
            <TouchableOpacity style={styles.statItem}>
              <Text style={styles.statNumber}>{postCount}</Text>
              <Text style={styles.statLabel}>Gönderi</Text>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <TouchableOpacity style={styles.statItem}>
              <Text style={styles.statNumber}>{followerCount}</Text>
              <Text style={styles.statLabel}>Takipçi</Text>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <TouchableOpacity style={styles.statItem}>
              <Text style={styles.statNumber}>{followingCount}</Text>
              <Text style={styles.statLabel}>Takip</Text>
            </TouchableOpacity>
          </View>

          {/* Action buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => router.push('/edit-profile' as any)}
              activeOpacity={0.75}
            >
              <Text style={styles.editBtnText}>Profili Düzenle</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.75}>
              <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Grid divider */}
        <View style={styles.gridDivider}>
          <Ionicons name="grid-outline" size={18} color={COLORS.accent} />
        </View>

        {/* Posts grid */}
        {posts.length === 0 ? (
          <View style={styles.emptyGrid}>
            <Ionicons name="images-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>Henüz gönderin yok</Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => router.push('/(tabs)/create')}
            >
              <Text style={styles.emptyBtnText}>İlk gönderini paylaş</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {posts.map((post) => (
              <TouchableOpacity
                key={post.id}
                onPress={() => router.push(`/post/${post.id}`)}
                style={styles.gridItem}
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
    paddingBottom: 60 + SAFE_BOTTOM + SPACE.lg,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  topBarTitle: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },

  // Profile header
  profileHeader: {
    alignItems: 'center',
    paddingHorizontal: SPACE.xl,
    paddingTop: SPACE.xl,
    paddingBottom: SPACE.lg,
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.border,
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  displayName: {
    fontSize: FONT.xl,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
    marginTop: SPACE.md,
  },
  bio: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACE.sm,
    lineHeight: 19,
    paddingHorizontal: SPACE.md,
  },

  // Stats
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACE.xl,
    gap: SPACE.xl,
  },
  statItem: {
    alignItems: 'center',
    minWidth: 56,
  },
  statNumber: {
    fontSize: FONT.xl,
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
    height: 28,
    backgroundColor: COLORS.border,
  },

  // Actions
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.xl,
    width: '100%',
  },
  editBtn: {
    flex: 1,
    paddingVertical: SPACE.sm + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  editBtnText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.error + '55',
    justifyContent: 'center',
    alignItems: 'center',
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
    gap: GRID_GAP,
    padding: 0,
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

  // Empty
  emptyGrid: {
    alignItems: 'center',
    paddingVertical: SPACE.xxxl,
    gap: SPACE.md,
  },
  emptyText: {
    fontSize: FONT.md,
    color: COLORS.textMuted,
  },
  emptyBtn: {
    marginTop: SPACE.sm,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
  },
  emptyBtnText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textOnAccent,
  },
})
