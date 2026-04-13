import { useState, useCallback, memo } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  ListRenderItem,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { userService } from '../../services/user.service';
import { postService } from '../../services/post.service';
import { useAuthStore } from '../../store/authStore';
import { Post } from '../../types';

const { width } = Dimensions.get('window');
const NUM_COLUMNS = 3;
const GRID_ITEM_SIZE = (width - 4) / NUM_COLUMNS; // 2px separator between items

// Profil header — FlatList ListHeaderComponent olarak kullanılır
interface ProfileHeaderProps {
  profile: any;
  onEditPress: () => void;
  onLogout: () => void;
}

const ProfileHeader = memo(({ profile, onEditPress, onLogout }: ProfileHeaderProps) => (
  <View style={styles.header}>
    <Image
      source={{
        uri: profile?.avatarUrl || `https://i.pravatar.cc/300?u=${profile?.id}`,
      }}
      style={styles.avatar}
    />
    <Text style={styles.displayName}>{profile?.displayName}</Text>
    <Text style={styles.username}>@{profile?.username}</Text>
    {profile?.bio ? (
      <Text style={styles.bio}>{profile.bio}</Text>
    ) : null}

    {/* İstatistikler */}
    <View style={styles.stats}>
      <View style={styles.statItem}>
        <Text style={styles.statNumber}>{profile?.stats?.postCount ?? 0}</Text>
        <Text style={styles.statLabel}>Gönderi</Text>
      </View>
      <TouchableOpacity style={styles.statItem}>
        <Text style={styles.statNumber}>{profile?.stats?.followerCount ?? 0}</Text>
        <Text style={styles.statLabel}>Takipçi</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.statItem}>
        <Text style={styles.statNumber}>{profile?.stats?.followingCount ?? 0}</Text>
        <Text style={styles.statLabel}>Takip</Text>
      </TouchableOpacity>
    </View>

    {/* Butonlar */}
    <View style={styles.buttonRow}>
      <TouchableOpacity style={styles.editButton} onPress={onEditPress}>
        <Text style={styles.editButtonText}>Profili Düzenle</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.logoutIconButton} onPress={onLogout}>
        <Text style={styles.logoutIcon}>🚪</Text>
      </TouchableOpacity>
    </View>

    {/* Grid başlığı çizgisi */}
    <View style={styles.gridDivider} />
  </View>
));

// Tek bir grid öğesi
interface GridItemProps {
  post: Post;
  onPress: (id: string) => void;
}

const GridItem = memo(({ post, onPress }: GridItemProps) => {
  const thumbUrl = post.thumbnailUrl || post.mediaUrls[0];
  const isVideo = post.mediaType === 'video';

  return (
    <TouchableOpacity
      style={styles.gridItem}
      onPress={() => onPress(post.id)}
      activeOpacity={0.85}
    >
      <Image
        source={{ uri: thumbUrl }}
        style={styles.gridImage}
        resizeMode="cover"
      />
      {isVideo && (
        <View style={styles.videoBadge}>
          <Text style={styles.videoBadgeText}>▶</Text>
        </View>
      )}
    </TouchableOpacity>
  );
});

export default function ProfileScreen() {
  const { logout } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadProfile = async (isRefresh = false) => {
    try {
      const profileData = await userService.getMyProfile();
      setProfile(profileData);

      // İlk sayfa gönderileri
      const postsData = await postService.getUserPosts(profileData.id);
      setPosts(postsData.data || []);
      setNextCursor(postsData.nextCursor ?? null);
      setHasMore(postsData.hasMore ?? false);
    } catch (error) {
      console.error('[PROFILE] Error:', error);
    } finally {
      setLoading(false);
      if (isRefresh) setRefreshing(false);
    }
  };

  const loadMore = async () => {
    if (!hasMore || loadingMore || !profile || !nextCursor) return;

    setLoadingMore(true);
    try {
      const postsData = await postService.getUserPosts(profile.id, nextCursor);
      setPosts((prev) => [...prev, ...(postsData.data || [])]);
      setNextCursor(postsData.nextCursor ?? null);
      setHasMore(postsData.hasMore ?? false);
    } catch (error) {
      console.error('[PROFILE] loadMore error:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadProfile();
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadProfile(true);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const handlePostPress = (id: string) => router.push(`/post/${id}`);

  const renderItem: ListRenderItem<Post> = ({ item }) => (
    <GridItem post={item} onPress={handlePostPress} />
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#1A5276" />
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyPosts}>
      <Text style={styles.emptyIcon}>📸</Text>
      <Text style={styles.emptyText}>Henüz gönderin yok</Text>
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => router.push('/(tabs)/create')}
      >
        <Text style={styles.createButtonText}>İlk Gönderiyi Oluştur</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#1A5276" style={{ marginTop: 100 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        numColumns={NUM_COLUMNS}
        ListHeaderComponent={
          <ProfileHeader
            profile={profile}
            onEditPress={() => router.push('/edit-profile')}
            onLogout={handleLogout}
          />
        }
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#1A5276" />
        }
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={posts.length === 0 ? styles.emptyContent : undefined}
        removeClippedSubviews
        maxToRenderPerBatch={12}
        windowSize={10}
        initialNumToRender={9}
        getItemLayout={(_data, index) => ({
          length: GRID_ITEM_SIZE,
          offset: GRID_ITEM_SIZE * Math.floor(index / NUM_COLUMNS),
          index,
        })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },

  // Profile header
  header: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 0,
    backgroundColor: '#FFFFFF',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F0F0F0',
    marginBottom: 16,
  },
  displayName: { fontSize: 22, fontWeight: '700', color: '#2C3E50' },
  username: { fontSize: 14, color: '#7F8C8D', marginTop: 4 },
  bio: {
    fontSize: 14,
    color: '#5D6D7E',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
    lineHeight: 20,
  },
  stats: { flexDirection: 'row', marginTop: 20, gap: 32 },
  statItem: { alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: '700', color: '#2C3E50' },
  statLabel: { fontSize: 12, color: '#7F8C8D', marginTop: 2 },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 8,
    width: '100%',
    paddingHorizontal: 0,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#1A5276',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  editButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  logoutIconButton: {
    width: 42,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  logoutIcon: { fontSize: 18 },
  gridDivider: {
    width: '100%',
    height: 1,
    backgroundColor: '#E5E7EB',
    marginTop: 20,
    marginBottom: 2,
  },

  // Grid
  columnWrapper: { gap: 2 },
  gridItem: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
    marginBottom: 2,
    position: 'relative',
  },
  gridImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F0F0F0',
  },
  videoBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  videoBadgeText: { color: '#FFFFFF', fontSize: 10 },

  // Empty
  emptyContent: { flex: 1 },
  emptyPosts: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { fontSize: 52, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#7F8C8D', marginBottom: 20 },
  createButton: {
    backgroundColor: '#1A5276',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  createButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },

  footerLoader: { paddingVertical: 16, alignItems: 'center' },
});
