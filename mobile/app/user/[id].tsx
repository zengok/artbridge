import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useUserProfile, useInfiniteUserPosts, useFollow, useUnfollow } from '../../hooks/useUser';
import { Colors } from '../../constants/Colors';
import { useLocalSearchParams, useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
const GRID_ITEM_SIZE = width / 3;

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  
  const { data: profile, isLoading: profileLoading } = useUserProfile(id as string, !!id);
  const { data: postsData, isLoading: postsLoading } = useInfiniteUserPosts(id as string);
  
  const followMutation = useFollow();
  const unfollowMutation = useUnfollow();

  const posts = postsData?.pages.flatMap(p => p.data) || [];

  const handleFollowPress = () => {
    if (!profile) return;
    
    if (profile.isFollowing) {
      Alert.alert('Emin misin?', `${profile.username} kişisini takipten çıkmak istediğine emin misin?`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Takibi Bırak', style: 'destructive', onPress: () => unfollowMutation.mutate(profile.id) }
      ]);
    } else {
      followMutation.mutate(profile.id);
    }
  };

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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{profile.username}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Info */}
        <View style={styles.profileSection}>
          <View style={styles.profileTopRow}>
            <Image 
              source={{ uri: profile.avatarUrl || 'https://via.placeholder.com/150' }} 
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
          {profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}
          
          <View style={styles.categoriesContainer}>
            {(profile.artCategories || []).map((cat) => (
              <View key={cat} style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>{cat}</Text>
              </View>
            ))}
          </View>

          {!profile.isOwnProfile && (
            <TouchableOpacity 
              style={[
                styles.followButton, 
                profile.isFollowing ? styles.followButtonFollowing : undefined
              ]}
              onPress={handleFollowPress}
              disabled={followMutation.isPending || unfollowMutation.isPending}
            >
              <Text style={[
                styles.followButtonText,
                profile.isFollowing ? styles.followButtonTextFollowing : undefined
              ]}>
                {profile.isFollowing ? 'Takip Ediliyor' : 'Takip Et'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Posts Grid */}
        <View style={styles.gridSection}>
          {postsLoading ? (
            <ActivityIndicator style={{ marginTop: 20 }} color={Colors.light.primary} />
          ) : posts.length > 0 ? (
            <View style={styles.grid}>
              {posts.map((post) => (
                <TouchableOpacity 
                  key={post.id} 
                  style={styles.gridItemContainer}
                  onPress={() => router.push(`/post/${post.id}`)}
                >
                  <Image 
                    source={{ uri: post.thumbnailUrl || post.mediaUrls[0] }} 
                    style={styles.gridItemImage} 
                    contentFit="cover"
                  />
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="camera-outline" size={60} color={Colors.light.textSecondary} />
              <Text style={styles.emptyText}>Henüz gönderi yok.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: Colors.light.error,
    fontSize: 16,
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
  },
  profileSection: {
    padding: 16,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: Colors.light.surface,
  },
  statsContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  displayName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
    marginBottom: 4,
  },
  bio: {
    fontSize: 14,
    color: Colors.light.textPrimary,
    marginBottom: 12,
    lineHeight: 20,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  categoryBadge: {
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryBadgeText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  followButton: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  followButtonFollowing: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border || '#E5E7EB',
  },
  followButtonText: {
    fontWeight: 'bold',
    color: '#FFF',
  },
  followButtonTextFollowing: {
    color: Colors.light.textPrimary,
  },
  gridSection: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItemContainer: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
    padding: 1,
  },
  gridItemImage: {
    width: '100%',
    height: '100%',
  },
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
