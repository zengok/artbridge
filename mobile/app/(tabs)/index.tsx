import { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { postService } from '../../services/post.service';
import { Post } from '../../types';
import PostCard from '../../components/PostCard';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { CommentSheet } from '../../components/CommentSheet';
import PostCardSkeleton from '../../components/PostCardSkeleton';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';

export default function FeedScreen() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const commentSheetRef = useRef<BottomSheetModal>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  const handleOpenComments = (postId: string) => {
    setSelectedPostId(postId);
    commentSheetRef.current?.present();
  };
  
  const loadFeed = async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else if (posts.length === 0) {
        setLoading(true);
      }
      
      const result = await postService.getFeed();
      setPosts(result.data);
      setNextCursor(result.nextCursor);
      setHasMore(result.hasMore);
      setError(null);
    } catch (err: any) {
      console.error('[FEED] Load error:', err);
      setError(err.message || 'Feed yüklenemedi');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
  
  const loadMore = async () => {
    if (!hasMore || loadingMore || !nextCursor) return;
    
    try {
      setLoadingMore(true);
      const result = await postService.getFeed(nextCursor);
      setPosts((prev) => [...prev, ...result.data]);
      setNextCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch (error) {
      console.error('[FEED] Load more error:', error);
    } finally {
      setLoadingMore(false);
    }
  };
  
  useFocusEffect(
    useCallback(() => {
      loadFeed();
    }, [])
  );
  
  if (error && posts.length === 0) {
    return <ErrorState message={error} onRetry={() => { setError(null); loadFeed(); }} />;
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.logo}>🎨 ArtBridge</Text>
        </View>
        <View style={{ padding: 16 }}>
          <PostCardSkeleton />
          <PostCardSkeleton />
          <PostCardSkeleton />
        </View>
      </SafeAreaView>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>🎨 ArtBridge</Text>
      </View>
      
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <PostCard post={item} onComment={() => handleOpenComments(item.id)} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        initialNumToRender={5}
        windowSize={10}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadFeed(true)}
            tintColor="#1A5276"
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <EmptyState
            icon="🎨"
            title="Henüz gönderi yok"
            message="İlk gönderini paylaş ve sanatını dünyayla buluştur!"
            actionLabel="Gönderi Oluştur"
            onAction={() => router.push('/(tabs)/create')}
          />
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footer}>
              <ActivityIndicator color="#1A5276" />
            </View>
          ) : null
        }
      />
      
      <CommentSheet
        ref={commentSheetRef}
        postId={selectedPostId}
        onCommentAdded={() => loadFeed(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  logo: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A5276',
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#7F8C8D',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  footer: {
    paddingVertical: 20,
  },
});
