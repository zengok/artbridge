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
import { postService } from '../../services/post.service'
import { useAuthStore } from '../../store/authStore'
import { UserProfile, Post } from '../../types'
import { colors, spacing, radius, typography } from '../../src/theme/tokens'
import { SAFE_BOTTOM } from '../../constants/theme'
import { SectionTitle, BodyText, Label, Caption } from '../../components/ui/Typography'
import Button from '../../components/ui/Button'
import Avatar from '../../components/ui/Avatar'

const { width } = Dimensions.get('window')
const GRID_GAP  = 2
const GRID_SIZE = (width - GRID_GAP * 2) / 3
type GridTab = 'posts' | 'saved'

export default function ProfileScreen() {
  const { logout } = useAuthStore()
  const [profile, setProfile]         = useState<UserProfile | null>(null)
  const [posts, setPosts]             = useState<Post[]>([])
  const [savedPosts, setSavedPosts]   = useState<Post[]>([])
  const [loading, setLoading]         = useState(true)
  const [refreshing, setRefreshing]   = useState(false)
  const [activeTab, setActiveTab]     = useState<GridTab>('posts')
  const [savedLoading, setSavedLoading] = useState(false)
  const [savedLoaded, setSavedLoaded] = useState(false)

  const loadProfile = async () => {
    try {
      const profileData: UserProfile = await userService.getMyProfile()
      setProfile(profileData)
      const postsData = await userService.getUserPosts(profileData.id)
      setPosts(postsData.data || [])
    } catch (error) {
      if (__DEV__) console.error('[PROFILE] Error:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const loadSaved = async () => {
    if (savedLoading) return
    try {
      setSavedLoading(true)
      const res = await postService.getSavedPosts()
      setSavedPosts(res.data ?? [])
      setSavedLoaded(true)
    } catch (err) {
      if (__DEV__) console.error('[SAVED]', err)
    } finally {
      setSavedLoading(false)
    }
  }

  const handleTabChange = (tab: GridTab) => {
    setActiveTab(tab)
    if (tab === 'saved' && !savedLoaded) loadSaved()
  }

  useFocusEffect(useCallback(() => {
    loadProfile()
    if (activeTab === 'saved') { setSavedLoaded(false); loadSaved() }
  }, []))

  const handleLogout = async () => {
    await logout()
    router.replace('/(auth)/login')
  }

  const postCount      = profile?.stats?.postCount      ?? profile?.postCount      ?? 0
  const followerCount  = profile?.stats?.followerCount  ?? profile?.followerCount  ?? 0
  const followingCount = profile?.stats?.followingCount ?? profile?.followingCount ?? 0
  const initials = (profile?.displayName ?? 'A').slice(0, 2).toUpperCase()

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.cream} />
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 100 }} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.cream} />

      {/* Top bar */}
      <View style={styles.topBar}>
        <SectionTitle>@{profile?.username}</SectionTitle>
        <View style={styles.topBarActions}>
          <TouchableOpacity onPress={() => router.push('/messages' as any)} style={styles.topBarBtn}>
            <Ionicons name="paper-plane-outline" size={22} color={colors.ink} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/settings/index' as any)} style={styles.topBarBtn}>
            <Ionicons name="settings-outline" size={22} color={colors.ink} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadProfile() }}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {/* Cover area */}
        <View style={styles.cover}>
          {/* Diagonal pattern overlay */}
          <View style={styles.coverPattern} />
        </View>

        {/* Avatar — overlaps cover */}
        <View style={styles.avatarRow}>
          <View style={styles.avatarWrap}>
            {profile?.avatarUrl ? (
              <Image
                source={{ uri: profile.avatarUrl }}
                style={styles.avatarImage}
                contentFit="cover"
                transition={200}
              />
            ) : (
              <Avatar initials={initials} size="lg" colorScheme="accent" />
            )}
            <TouchableOpacity
              style={styles.avatarEdit}
              onPress={() => router.push('/edit-profile' as any)}
            >
              <Ionicons name="camera" size={11} color={colors.white} />
            </TouchableOpacity>
          </View>

          {/* Edit / Logout buttons */}
          <View style={styles.actionGroup}>
            <Button
              variant="outline"
              label="Düzenle"
              onPress={() => router.push('/edit-profile' as any)}
            />
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={18} color={colors.accent} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile info */}
        <View style={styles.profileInfo}>
          <SectionTitle>{profile?.displayName}</SectionTitle>
          {profile?.bio
            ? <BodyText style={styles.bio}>{profile.bio}</BodyText>
            : null}

          {/* Stats */}
          <View style={styles.statsRow}>
            <TouchableOpacity style={styles.statItem}>
              <Text style={styles.statNumber}>{postCount}</Text>
              <Label style={styles.statLabel}>Eser</Label>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <TouchableOpacity style={styles.statItem}>
              <Text style={styles.statNumber}>{followerCount}</Text>
              <Label style={styles.statLabel}>Takipçi</Label>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <TouchableOpacity style={styles.statItem}>
              <Text style={styles.statNumber}>{followingCount}</Text>
              <Label style={styles.statLabel}>Takip</Label>
            </TouchableOpacity>
          </View>
        </View>

        {/* Separator + tab bar */}
        <View style={styles.separator} />
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'posts' && styles.tabActive]}
            onPress={() => handleTabChange('posts')}
          >
            <Ionicons
              name={activeTab === 'posts' ? 'grid' : 'grid-outline'}
              size={20}
              color={activeTab === 'posts' ? colors.ink : colors.muted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'saved' && styles.tabActive]}
            onPress={() => handleTabChange('saved')}
          >
            <Ionicons
              name={activeTab === 'saved' ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={activeTab === 'saved' ? colors.ink : colors.muted}
            />
          </TouchableOpacity>
        </View>

        {/* Posts grid */}
        {activeTab === 'posts' && (
          posts.length === 0
            ? (
              <View style={styles.emptyGrid}>
                <Ionicons name="images-outline" size={48} color={colors.muted} />
                <Caption>Henüz gönderin yok</Caption>
                <TouchableOpacity
                  style={styles.emptyBtn}
                  onPress={() => router.push('/(tabs)/create')}
                >
                  <Caption style={{ color: colors.white }}>İlk gönderini paylaş</Caption>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.grid}>
                {posts.map((post: Post) => (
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
                    {post.contentType === 'REEL' && (
                      <View style={styles.videoBadge}>
                        <Ionicons name="play" size={10} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )
        )}

        {/* Saved grid */}
        {activeTab === 'saved' && (
          savedLoading
            ? <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xl }} />
            : savedPosts.length === 0
              ? (
                <View style={styles.emptyGrid}>
                  <Ionicons name="bookmark-outline" size={48} color={colors.muted} />
                  <Caption>Kayıtlı gönderin yok</Caption>
                  <TouchableOpacity
                    style={styles.emptyBtn}
                    onPress={() => router.push('/(tabs)/explore' as any)}
                  >
                    <Caption style={{ color: colors.white }}>Keşfet</Caption>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.grid}>
                  {savedPosts.map((post: Post) => (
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
                      <View style={styles.savedBadge}>
                        <Ionicons name="bookmark" size={10} color={colors.accent} />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  scrollContent: {
    paddingBottom: 60 + SAFE_BOTTOM + spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  topBarBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Cover
  cover: {
    height: 100,
    backgroundColor: colors.catVisual,
    overflow: 'hidden',
    position: 'relative',
  },
  coverPattern: {
    position: 'absolute',
    inset: 0,
    // Diagonal stripe effect via background — RN doesn't support CSS gradients natively,
    // so we use opacity overlay
    opacity: 0.25,
    backgroundColor: colors.ink,
    transform: [{ rotate: '-20deg' }, { scaleX: 1.5 }],
  },
  // Avatar row
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginTop: -32,
    marginBottom: spacing.sm,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: colors.cream,
    backgroundColor: colors.border,
  },
  avatarEdit: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.cream,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Profile info
  profileInfo: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  bio: {
    color: colors.muted,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    marginTop: spacing.sm,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontFamily: typography.serif,
    fontSize: 20,
    color: colors.ink,
  },
  statLabel: {
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: spacing.lg,
  },
  // Tab bar
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.ink,
  },
  // Grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  gridItem: {
    width: GRID_SIZE,
    height: GRID_SIZE,
    position: 'relative',
  },
  gridThumb: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.border,
  },
  videoBadge: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: radius.sm,
    padding: 3,
  },
  savedBadge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: radius.sm,
    padding: 3,
  },
  // Empty
  emptyGrid: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: spacing.md,
  },
  emptyBtn: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
})
