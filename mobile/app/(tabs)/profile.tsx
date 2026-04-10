import { useState, useCallback } from 'react';
import {
  View, Text, Image, StyleSheet, TouchableOpacity, ScrollView,
  FlatList, Dimensions, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { userService } from '../../services/user.service';
import { useAuthStore } from '../../store/authStore';

const { width } = Dimensions.get('window');
const GRID_SIZE = (width - 6) / 3;

export default function ProfileScreen() {
  const { logout } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const loadProfile = async () => {
    try {
      const [profileData, postsData] = await Promise.all([
        userService.getMyProfile(),
        userService.getUserPosts('me').catch(() => ({ data: [] })),
      ]);
      setProfile(profileData);
      // getMyProfile'dan user.id al, sonra posts çek
      const userPosts = await userService.getUserPosts(profileData.id);
      setPosts(userPosts.data || []);
    } catch (error) {
      console.error('[PROFILE] Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
  
  useFocusEffect(useCallback(() => { loadProfile(); }, []));
  
  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };
  
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#1A5276" style={{ marginTop: 100 }} />
      </SafeAreaView>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadProfile(); }}
          />
        }
      >
        <View style={styles.header}>
          <Image
            source={{
              uri: profile?.avatarUrl || `https://i.pravatar.cc/300?u=${profile?.id}`,
            }}
            style={styles.avatar}
          />
          <Text style={styles.displayName}>{profile?.displayName}</Text>
          <Text style={styles.username}>@{profile?.username}</Text>
          {profile?.bio && <Text style={styles.bio}>{profile.bio}</Text>}
          
          <View style={styles.stats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{profile?.stats?.postCount || 0}</Text>
              <Text style={styles.statLabel}>Gönderi</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{profile?.stats?.followerCount || 0}</Text>
              <Text style={styles.statLabel}>Takipçi</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{profile?.stats?.followingCount || 0}</Text>
              <Text style={styles.statLabel}>Takip</Text>
            </View>
          </View>
          
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => router.push('/edit-profile')}
            >
              <Text style={styles.editButtonText}>Profili Düzenle</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.logoutIconButton} onPress={handleLogout}>
              <Text style={styles.logoutIcon}>🚪</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.gridContainer}>
          {posts.length === 0 ? (
            <View style={styles.emptyPosts}>
              <Text style={styles.emptyIcon}>📸</Text>
              <Text style={styles.emptyText}>Henüz gönderin yok</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {posts.map((post) => (
                <TouchableOpacity key={post.id} style={styles.gridItem}>
                  <Image
                    source={{ uri: post.thumbnailUrl || post.mediaUrls[0] }}
                    style={styles.gridImage}
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F0F0F0', marginBottom: 16 },
  displayName: { fontSize: 22, fontWeight: '700', color: '#2C3E50' },
  username: { fontSize: 14, color: '#7F8C8D', marginTop: 4 },
  bio: { fontSize: 14, color: '#5D6D7E', textAlign: 'center', marginTop: 8, paddingHorizontal: 20 },
  stats: { flexDirection: 'row', marginTop: 20, gap: 32 },
  statItem: { alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: '700', color: '#2C3E50' },
  statLabel: { fontSize: 12, color: '#7F8C8D', marginTop: 2 },
  buttonRow: { flexDirection: 'row', marginTop: 20, gap: 8, width: '100%', paddingHorizontal: 16 },
  editButton: {
    flex: 1,
    backgroundColor: '#1A5276',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  editButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  logoutIconButton: {
    width: 40,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutIcon: { fontSize: 18 },
  gridContainer: { padding: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  gridItem: { width: GRID_SIZE, height: GRID_SIZE },
  gridImage: { width: '100%', height: '100%', backgroundColor: '#F0F0F0' },
  emptyPosts: { alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 14, color: '#7F8C8D' },
});
