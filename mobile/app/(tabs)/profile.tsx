import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useMyProfile, useInfiniteUserPosts } from '../../hooks/useUser';
import { Colors } from '../../constants/Colors';
import { useAuthStore } from '../../store/authStore';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
const GRID_ITEM_SIZE = width / 3;

export default function ProfileScreen() {
  const router = useRouter();
  const { logout } = useAuthStore();
  const { data: profile, isLoading: profileLoading } = useMyProfile();
  const { 
    data: postsData, 
    isLoading: postsLoading,
  } = useInfiniteUserPosts(profile?.id || '');

  const posts = postsData?.pages.flatMap(p => p.data) || [];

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
        <Text style={styles.errorText}>Profil yüklenemedi</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{profile.username}</Text>
        <TouchableOpacity onPress={() => logout()}>
          <Ionicons name="log-out-outline" size={24} color={Colors.light.textPrimary} />
        </TouchableOpacity>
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
                <Text style={styles.statNumber}>{profile.stats.postCount}</Text>
                <Text style={styles.statLabel}>Gönderi</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{profile.stats.followerCount}</Text>
                <Text style={styles.statLabel}>Takipçi</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{profile.stats.followingCount}</Text>
                <Text style={styles.statLabel}>Takip</Text>
              </View>
            </View>
          </View>

          <Text style={styles.displayName}>{profile.displayName}</Text>
          {profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}
          
          <View style={styles.categoriesContainer}>
            {profile.artCategories.map((cat) => (
              <View key={cat} style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>{cat}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => router.push('/edit-profile')}
          >
            <Text style={styles.editButtonText}>Profili Düzenle</Text>
          </TouchableOpacity>

          <View style={styles.settingsContainer}>
            <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/settings/notifications')}>
              <Ionicons name="notifications-outline" size={20} color={Colors.light.textPrimary} />
              <Text style={styles.settingText}>Bildirim Ayarları</Text>
              <Ionicons name="chevron-forward" size={20} color={Colors.light.textSecondary} style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/legal/privacy')}>
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.light.textPrimary} />
              <Text style={styles.settingText}>KVKK ve Gizlilik</Text>
              <Ionicons name="chevron-forward" size={20} color={Colors.light.textSecondary} style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/legal/terms')}>
              <Ionicons name="document-text-outline" size={20} color={Colors.light.textPrimary} />
              <Text style={styles.settingText}>Kullanım Şartları</Text>
              <Ionicons name="chevron-forward" size={20} color={Colors.light.textSecondary} style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.settingRow} onPress={() => {
              import('react-native').then(({ Alert }) => {
                Alert.alert(
                  "Hesabımı Sil",
                  "Hesabınızı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.",
                  [
                    { text: "İptal", style: "cancel" },
                    { text: "Sil", style: "destructive", onPress: async () => {
                      try {
                        const { default: api } = await import('../../services/api');
                        await api.delete('/users/me');
                        logout();
                      } catch (e) {
                        Alert.alert("Hata", "Hesap silinirken bir hata oluştu");
                      }
                    }}
                  ]
                );
              });
            }}>
              <Ionicons name="trash-outline" size={20} color={Colors.light.error} />
              <Text style={[styles.settingText, { color: Colors.light.error }]}>Hesabımı Sil</Text>
            </TouchableOpacity>
          </View>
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
  editButton: {
    backgroundColor: Colors.light.surface,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border || '#E5E7EB',
  },
  editButtonText: {
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
  },
  settingsContainer: {
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.light.surface,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
  },
  settingText: {
    marginLeft: 12,
    fontSize: 15,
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
