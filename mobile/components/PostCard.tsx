import { useState, memo } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
} from 'react-native-reanimated';
import { postService } from '../services/post.service';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Post, CATEGORIES } from '../types';
import { formatRelativeTime } from '../utils/time';
import VideoPlayer from './VideoPlayer';
import { ResizeMode } from 'expo-av';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface PostCardProps {
  post: Post;
  onPress?: () => void;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onUserPress?: () => void;
}

function PostCard({
  post,
  onPress,
  onLike,
  onComment,
  onShare,
  onUserPress,
}: PostCardProps) {
  const [imageError, setImageError] = useState(false);
  const [isLiked, setIsLiked] = useState(post.isLiked || false);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const scale = useSharedValue(1);
  
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  
  const handleLike = async () => {
    // Optimistic update
    const newLiked = !isLiked;
    setIsLiked(newLiked);
    setLikeCount((prev) => (newLiked ? prev + 1 : prev - 1));
    
    // Animasyon
    scale.value = withSequence(
      withSpring(1.3, { damping: 3 }),
      withSpring(1)
    );
    
    // API çağrısı
    try {
      const result = await postService.toggleLike(post.id);
      setIsLiked(result.liked);
      setLikeCount(result.likeCount);
    } catch (error) {
      // Rollback
      setIsLiked(!newLiked);
      setLikeCount((prev) => (newLiked ? prev - 1 : prev + 1));
      console.error('[LIKE ERROR]', error);
    }
  };
  
  const category = CATEGORIES.find((c) => c.value === post.category);
  const mediaUrl = post.mediaUrls[0];
  const isVideo = post.mediaType === 'video';

  return (
    <View style={styles.container}>
      {/* Header */}
      <TouchableOpacity style={styles.header} onPress={onUserPress}>
        <Image
          source={{
            uri: post.user.avatarUrl || `https://i.pravatar.cc/150?u=${post.user.id}`,
          }}
          style={styles.avatar}
        />
        <View style={styles.headerText}>
          <Text style={styles.displayName}>{post.user.displayName}</Text>
          <Text style={styles.username}>@{post.user.username}</Text>
        </View>
        <View style={[styles.categoryBadge, { backgroundColor: category?.color }]}>
          <Text style={styles.categoryText}>
            {category?.icon} {category?.label}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Media */}
      {isVideo ? (
        <VideoPlayer
          uri={mediaUrl}
          thumbnailUri={post.thumbnailUrl}
          style={styles.media}
          resizeMode={ResizeMode.COVER}
          showControls
        />
      ) : (
        <TouchableOpacity activeOpacity={0.95} onPress={onPress}>
          {imageError ? (
            <View style={styles.mediaError}>
              <Text style={styles.mediaErrorText}>Görsel yüklenemedi</Text>
            </View>
          ) : (
            <Image
              source={{ uri: mediaUrl }}
              style={styles.media}
              onError={() => setImageError(true)}
              resizeMode="cover"
            />
          )}
        </TouchableOpacity>
      )}
      
      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
          <Animated.Text style={[styles.actionIcon, animatedStyle]}>
            {isLiked ? '❤️' : '🤍'}
          </Animated.Text>
          <Text style={styles.actionCount}>{likeCount}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButton} onPress={onComment}>
          <Text style={styles.actionIcon}>💬</Text>
          <Text style={styles.actionCount}>{post.commentCount}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButton} onPress={onShare}>
          <Text style={styles.actionIcon}>🔗</Text>
        </TouchableOpacity>
      </View>
      
      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {post.title}
        </Text>
        {post.description && (
          <Text style={styles.description} numberOfLines={3}>
            {post.description}
          </Text>
        )}
        <Text style={styles.time}>{formatRelativeTime(post.createdAt)}</Text>
      </View>
    </View>
  );
}

export default memo(PostCard, (prev, next) => {
  return (
    prev.post.id === next.post.id &&
    prev.post.likeCount === next.post.likeCount &&
    prev.post.commentCount === next.post.commentCount &&
    prev.post.isLiked === next.post.isLiked
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
  },
  headerText: {
    flex: 1,
    marginLeft: 12,
  },
  displayName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2C3E50',
  },
  username: {
    fontSize: 13,
    color: '#7F8C8D',
    marginTop: 2,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  media: {
    width: SCREEN_WIDTH - 32,
    height: SCREEN_WIDTH - 32,
    backgroundColor: '#F0F0F0',
  },
  mediaError: {
    width: SCREEN_WIDTH - 32,
    height: SCREEN_WIDTH - 32,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaErrorText: {
    color: '#95A5A6',
    fontSize: 14,
  },
  actions: {
    flexDirection: 'row',
    padding: 12,
    gap: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionIcon: {
    fontSize: 22,
  },
  likedIcon: {
    // Emoji renk değişimi için ek stil
  },
  actionCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C3E50',
  },
  content: {
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#5D6D7E',
    lineHeight: 20,
    marginBottom: 8,
  },
  time: {
    fontSize: 12,
    color: '#95A5A6',
  },
});
