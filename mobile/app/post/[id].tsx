import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ResizeMode } from 'expo-av';
import { usePost } from '../../hooks/usePosts';
import VideoPlayer from '../../components/VideoPlayer';
import CommentSection from '../../components/CommentSection';
import { Colors } from '../../constants/Colors';
import { CATEGORIES } from '../../types';
import { formatRelativeTime } from '../../utils/time';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: post, isLoading, isError } = usePost(id as string, !!id);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  if (isError || !post) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Gönderi bulunamadı.</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Geri Dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isVideo = post.mediaType === 'video';
  const mediaUrl = post.mediaUrls[0];
  const category = CATEGORIES.find((c) => c.value === post.category);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Gönderi</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Medya */}
        {isVideo ? (
          <VideoPlayer
            uri={mediaUrl}
            thumbnailUri={post.thumbnailUrl}
            style={styles.videoPlayer}
            resizeMode={ResizeMode.CONTAIN}
            showControls
            autoPlay={false}
          />
        ) : (
          <Image
            source={{ uri: mediaUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        )}

        {/* Gönderi Bilgileri */}
        <View style={styles.postInfo}>
          {/* Kullanıcı satırı */}
          <TouchableOpacity
            style={styles.userRow}
            onPress={() => router.push(`/user/${post.user.id}`)}
          >
            <Image
              source={{
                uri: post.user.avatarUrl || `https://i.pravatar.cc/150?u=${post.user.id}`,
              }}
              style={styles.avatar}
            />
            <View style={styles.userText}>
              <Text style={styles.displayName}>{post.user.displayName}</Text>
              <Text style={styles.username}>@{post.user.username}</Text>
            </View>
            {category && (
              <View style={[styles.categoryBadge, { backgroundColor: category.color }]}>
                <Text style={styles.categoryText}>
                  {category.icon} {category.label}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Başlık ve Açıklama */}
          <Text style={styles.title}>{post.title}</Text>
          {post.description && (
            <Text style={styles.description}>{post.description}</Text>
          )}

          {/* Zaman + İstatistikler */}
          <View style={styles.metaRow}>
            <Text style={styles.time}>{formatRelativeTime(post.createdAt)}</Text>
            <View style={styles.statsRow}>
              <Text style={styles.statText}>❤️ {post.likeCount}</Text>
              <Text style={styles.statText}>💬 {post.commentCount}</Text>
            </View>
          </View>
        </View>

        {/* Yorumlar */}
        <CommentSection postId={post.id} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 16, color: Colors.light.textSecondary, marginBottom: 16 },
  backButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  backButtonText: { color: '#FFF', fontWeight: 'bold' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.light.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
  },
  headerButton: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.light.textPrimary },
  headerSpacer: { width: 32 },

  videoPlayer: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.75, // 4:3 aspect
  },
  image: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
    backgroundColor: '#F0F0F0',
  },

  postInfo: {
    backgroundColor: Colors.light.background,
    padding: 16,
    marginBottom: 10,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0F0F0',
  },
  userText: { flex: 1, marginLeft: 12 },
  displayName: { fontSize: 15, fontWeight: '600', color: Colors.light.textPrimary },
  username: { fontSize: 13, color: Colors.light.textSecondary, marginTop: 2 },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.textPrimary,
    marginBottom: 8,
    lineHeight: 26,
  },
  description: {
    fontSize: 15,
    color: Colors.light.textPrimary,
    lineHeight: 22,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  time: { fontSize: 13, color: Colors.light.textSecondary },
  statsRow: { flexDirection: 'row', gap: 16 },
  statText: { fontSize: 14, color: Colors.light.textSecondary, fontWeight: '600' },
});
