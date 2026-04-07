import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { Post } from '../types';
import { Colors } from '../constants/Colors';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import { useLikePost } from '../hooks/useLike';
import { Share } from 'react-native';
import api from '../services/api';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence, withTiming, runOnJS, withDelay } from 'react-native-reanimated';
import CommentSection from './CommentSection';

const { width } = Dimensions.get('window');

interface PostCardProps {
  post: Post;
  onPress?: () => void;
  onUserPress?: (userId: string) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  MUZIK: '#8E44AD',
  TIYATRO: '#E74C3C',
  RESIM: '#3498DB',
  DANS: '#E67E22',
  EDEBIYAT: '#27AE60',
  FOTOGRAF: '#1ABC9C',
  DIGER: '#95A5A6',
};

const CATEGORY_LABELS: Record<string, string> = {
  MUZIK: '🎵 Müzik',
  TIYATRO: '🎭 Tiyatro',
  RESIM: '🎨 Resim',
  DANS: '💃 Dans',
  EDEBIYAT: '📝 Edebiyat',
  FOTOGRAF: '📷 Fotoğraf',
  DIGER: '✨ Diğer',
};

export default function PostCard({ post, onPress, onUserPress }: PostCardProps) {
  const isVideo = post.mediaUrls[0]?.includes('.mp4') || post.mediaUrls[0]?.includes('video');
  const catColor = CATEGORY_COLORS[post.category] || CATEGORY_COLORS.DIGER;
  const timeAgo = formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: tr });
  
  const { mutate: toggleLike } = useLikePost();
  
  const [commentSectionVisible, setCommentSectionVisible] = useState(false);
  
  // Animations
  const likeScale = useSharedValue(1);
  const bigHeartScale = useSharedValue(0);
  const bigHeartOpacity = useSharedValue(0);

  let lastTap = useRef<number>(0);

  const handleLike = () => {
    // Animate small heart
    likeScale.value = withSequence(
      withTiming(1.3, { duration: 100 }),
      withSpring(1)
    );
    toggleLike({ postId: post.id });
  };

  const likeAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: likeScale.value }]
    };
  });

  const bigHeartAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: bigHeartScale.value }],
      opacity: bigHeartOpacity.value
    };
  });

  const handleDoubleTap = () => {
    const now = Date.now();
    const DOUBLE_PRESS_DELAY = 300;
    if (lastTap.current && now - lastTap.current < DOUBLE_PRESS_DELAY) {
      // Double tap detected
      bigHeartScale.value = 0;
      bigHeartOpacity.value = 1;
      bigHeartScale.value = withSequence(
        withSpring(1.2),
        withSpring(1)
      );
      bigHeartOpacity.value = withDelay(800, withTiming(0, { duration: 300 }));

      if (!post.isLiked) {
        handleLike();
      }
    } else {
      lastTap.current = now;
      if (onPress) {
        // We delay single tap execution slightly to allow double tap to catch
        setTimeout(() => {
          if (Date.now() - lastTap.current >= DOUBLE_PRESS_DELAY) {
            onPress();
          }
        }, DOUBLE_PRESS_DELAY);
      }
    }
  };

  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: `${post.user.displayName} ArtBridge'de harika bir içerik paylaştı! 🎨\n\n${post.title}\n\nArtBridge'de keşfet: https://artbridge.app/post/${post.id}`,
      });
      if (result.action === Share.sharedAction) {
        await api.post(`/posts/${post.id}/share`);
      }
    } catch (e) {
      // User cancelled share or error
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.userInfo} onPress={() => onUserPress?.(post.user.id)}>
          <Image 
            source={{ uri: post.user.avatarUrl || 'https://via.placeholder.com/150' }} 
            style={styles.avatar} 
          />
          <View>
            <Text style={styles.displayName}>{post.user.displayName}</Text>
            <Text style={styles.username}>@{post.user.username}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity>
          <Ionicons name="ellipsis-horizontal" size={20} color={Colors.light.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Media */}
      <TouchableOpacity activeOpacity={1} onPress={handleDoubleTap}>
        <View style={styles.mediaContainer}>
          <View style={[styles.badge, { backgroundColor: catColor }]}>
            <Text style={styles.badgeText}>{CATEGORY_LABELS[post.category]}</Text>
          </View>
          
          {isVideo ? (
            <Video
              source={{ uri: post.mediaUrls[0] }}
              style={styles.media}
              useNativeControls
              resizeMode={ResizeMode.COVER}
              isLooping
            />
          ) : (
            <Image 
              source={{ uri: post.mediaUrls[0] }} 
              style={styles.media} 
              contentFit="cover"
            />
          )}

          {/* Big animated heart for double tap */}
          <Animated.View style={[styles.overlayHeartContainer, bigHeartAnimatedStyle]} pointerEvents="none">
            <Ionicons name="heart" size={100} color={Colors.light.error} />
          </Animated.View>
        </View>
      </TouchableOpacity>

      {/* Actions */}
      <View style={styles.actions}>
        <View style={styles.actionLeft}>
          <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
            <Animated.View style={likeAnimatedStyle}>
              <Ionicons 
                name={post.isLiked ? "heart" : "heart-outline"} 
                size={26} 
                color={post.isLiked ? Colors.light.error : Colors.light.textPrimary} 
              />
            </Animated.View>
            <Text style={styles.actionText}>{post.likeCount}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton} onPress={() => setCommentSectionVisible(true)}>
            <Ionicons name="chatbubble-outline" size={24} color={Colors.light.textPrimary} />
            <Text style={styles.actionText}>{post.commentCount}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
            <Ionicons name="share-social-outline" size={24} color={Colors.light.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title}>{post.title}</Text>
        {post.description && (
          <Text style={styles.description} numberOfLines={2}>
            <Text style={styles.usernameText}>{post.user.username} </Text>
            {post.description}
          </Text>
        )}
        <Text style={styles.timeAgo}>{timeAgo}</Text>
      </View>

      {/* Comment Section Bottom Sheet */}
      <CommentSection 
        isVisible={commentSectionVisible} 
        onClose={() => setCommentSectionVisible(false)} 
        postId={post.id} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.light.background,
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  displayName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
  },
  username: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  mediaContainer: {
    position: 'relative',
    width: '100%',
    height: width, // 1:1 Aspect ratio
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  overlayHeartContainer: {
    position: 'absolute',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
  },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    zIndex: 1,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
    padding: 12,
    alignItems: 'center',
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  actionText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '500',
    color: Colors.light.textPrimary,
  },
  content: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
    marginBottom: 4,
  },
  usernameText: {
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
  },
  description: {
    fontSize: 14,
    color: Colors.light.textPrimary,
    lineHeight: 20,
  },
  timeAgo: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 6,
  },
});
