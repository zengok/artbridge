import React, { memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Alert,
  Image,
  FlatList,
  ListRenderItem,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUserProfile, useInfiniteUserPosts, useFollow, useUnfollow } from '../../hooks/useUser';
import { Colors } from '../../constants/Colors';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Post } from '../../types';

const { width } = Dimensions.get('window');
const NUM_COLUMNS = 3;
const GRID_ITEM_SIZE = (width - 4) / NUM_COLUMNS;

interface GridItemProps {
  post: Post;
  onPress: (id: string) => void;
}

const GridItem = memo(({ post, onPress }: GridItemProps) => {
  const thumbUrl = post.thumbnailUrl || post.mediaUrls[0];
  const isVideo = post.mediaType === 'video';

  return (
    <TouchableOpacity
      style={styles.gridItemContainer}
      onPress={() => onPress(post.id)}
      activeOpacity={0.85}
    >
      <Image
        source={{ uri: thumbUrl }}
        style={styles.gridItemImage}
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

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data: profile, isLoading: profileLoading } = useUserProfile(id as string, !!id);
  const { data: postsData, isLoading: postsLoading, fetchNextPage, hasNextPage } =
    useInfiniteUserPosts(id as string);

  const followMutation = useFollow();
  const unfollowMutation = useUnfollow();

  const posts = postsData?.pages.flatMap((p) => p.data) || [];

  const handleFollowPress = () => {
    if (!profile) return;

    if (profile.isFollowing) {
      Alert.alert(
        'Takibi Bırak',
        `${profile.displayName} kişisini takipten çıkmak istiyor musun?`,
        [
          { text: 'Vazgeç', style: 'cancel' },
          {
            text: 'Takibi Bırak',
            style: 'destructive',
            onPress: () => unfollowMutation.mutate(profile.id),
          },
        ]
      );
    } else {
      followMutation.mutate(profile.id);
    }
  };

  const handlePostPress = (postId: string) => router.push(`/post/${postId}`);

  const loadMore = () => {
    if (hasNextPage) fetchNextPage();
  };

  const renderItem: ListRenderItem<Post> = ({ item }) => (
    <GridItem post={item} onPress={handlePostPress} />
  );

  if (profileLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.errorText}>Profil bulunamadı</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Geri Dön</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isMutating = followMutation.isPending || unfollowMutation.isPending;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBackBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {profile.username}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        numColumns={NUM_COLUMNS}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        removeClippedSubviews
        maxToRenderPerBatch={12}
        windowSize={10}
        initialNumToRender={9}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.profileSection}>
            {/* Avatar + İstatistikler */}
            <View style={styles.profileTopRow}>
              <Image
                source={{
                  uri: profile.avatarUrl || `https://i.pravatar.cc/150?u=${profile.id}`,
                }}
                style={styles.avatar}
              />
              <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{profile.stats?.postCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Gönderi</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{profile.stats?.followerCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Takipçi</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{profile.stats?.followingCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Takip</Text>
                </View>
              </View>
            </View>

            <Text style={styles.displayName}>{profile.displayName}</Text>
            {profile.bio ? (
              <Text style={styles.bio}>{profile.bio}</Text>
            ) : null}

            {/* Takip / Düzenle butonu */}
            {!profile.isOwnProfile ? (
              <TouchableOpacity
                style={[
                  styles.followButton,
                  profile.isFollowing && styles.followButtonFollowing,
                ]}
                onPress={handleFollowPress}
                disabled={isMutating}
              >
                {isMutating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text
                    style={[
                      styles.followButtonText,
                      profile.isFollowing && styles.followButtonTextFollowing,
                    ]}
                  >
                    {profile.isFollowing ? 'Takip Ediliyor' : 'Takip Et'}
                  </Text>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.editProfileButton}
                onPress={() => router.push('/edit-profile')}
              >
                <Text style={styles.editProfileButtonText}>Profili Düzenle</Text>
              </TouchableOpacity>
            )}

            <View style={styles.gridDivider} />

            {postsLoading && (
              <ActivityIndicator
                style={{ marginVertical: 20 }}
                color={Colors.light.primary}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          !postsLoading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="camera-outline" size={52} color={Colors.light.textSecondary} />
              <Text style={styles.emptyText}>Henüz gönderi yok.</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: Colors.light.error, fontSize: 16, marginBottom: 16 },
  backButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  backButtonText: { color: '#FFF', fontWeight: 'bold' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
    backgroundColor: Colors.light.background,
  },
  headerBackBtn: { padding: 4 },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.textPrimary,
    marginHorizontal: 8,
  },

  profileSection: { padding: 16, backgroundColor: Colors.light.background },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#F0F0F0',
  },
  statsContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: 16,
  },
  statItem: { alignItems: 'center' },
  statNumber: { fontSize: 18, fontWeight: '700', color: Colors.light.textPrimary },
  statLabel: { fontSize: 12, color: Colors.light.textSecondary, marginTop: 4 },
  displayName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.textPrimary,
    marginBottom: 4,
  },
  bio: {
    fontSize: 14,
    color: Colors.light.textPrimary,
    lineHeight: 20,
    marginBottom: 12,
  },
  followButton: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  followButtonFollowing: {
    backgroundColor: Colors.light.background,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  followButtonText: { fontWeight: '700', color: '#FFF', fontSize: 14 },
  followButtonTextFollowing: { color: Colors.light.textPrimary },
  editProfileButton: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  editProfileButtonText: { fontWeight: '600', color: Colors.light.textPrimary, fontSize: 14 },
  gridDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginTop: 16,
    marginBottom: 2,
  },

  // Grid
  columnWrapper: { gap: 2 },
  gridItemContainer: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
    marginBottom: 2,
    position: 'relative',
  },
  gridItemImage: { width: '100%', height: '100%', backgroundColor: '#F0F0F0' },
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

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    marginTop: 16,
    color: Colors.light.textSecondary,
    fontSize: 16,
  },
});
