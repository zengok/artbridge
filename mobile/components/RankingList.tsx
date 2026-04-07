import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useCurrentMonthRankings } from '../hooks/useRankings';
import { Colors } from '../constants/Colors';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface RankingListProps {
  category: string;
}

export default function RankingList({ category }: RankingListProps) {
  const { data: rankings, isLoading } = useCurrentMonthRankings(category);
  const router = useRouter();

  if (isLoading) {
    return <ActivityIndicator style={styles.loader} color={Colors.light.primary} />;
  }

  if (!rankings || rankings.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Bu ayki sıralama henüz oluşmadı veya hesaplanmadı.</Text>
      </View>
    );
  }

  const renderRankingItem = ({ item }: { item: any }) => {
    let rankColor = Colors.light.textPrimary;
    if (item.rank === 1) rankColor = '#F1C40F'; // Gold
    else if (item.rank === 2) rankColor = '#95A5A6'; // Silver
    else if (item.rank === 3) rankColor = '#D35400'; // Bronze

    return (
      <TouchableOpacity 
        style={styles.itemContainer} 
        onPress={() => router.push(`/post/${item.postId}` as any)}
      >
        <View style={styles.rankContainer}>
          <Text style={[styles.rankNumber, { color: rankColor }]}>#{item.rank}</Text>
        </View>
        
        <Image 
          source={{ uri: item.post.thumbnailUrl || item.post.mediaUrls[0] }} 
          style={styles.postThumbnail} 
        />
        
        <View style={styles.contentContainer}>
          <Text style={styles.postTitle} numberOfLines={1}>{item.post.title}</Text>
          <View style={styles.userRow}>
            <Image 
              source={{ uri: item.user.avatarUrl || 'https://via.placeholder.com/20' }} 
              style={styles.userAvatar} 
            />
            <Text style={styles.username}>@{item.user.username}</Text>
          </View>
        </View>
        
        <View style={styles.scoreContainer}>
          <Ionicons name="star" size={16} color="#F1C40F" />
          <Text style={styles.scoreText}>{item.score.toFixed(1)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ayın En İyileri - {category}</Text>
      <FlatList
        data={rankings}
        keyExtractor={item => item.id}
        renderItem={renderRankingItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  loader: {
    marginVertical: 30,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 12,
  },
  itemContainer: {
    width: 200,
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    marginHorizontal: 4,
    padding: 10,
    flexDirection: 'column',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  rankContainer: {
    position: 'absolute',
    top: -10,
    left: 10,
    backgroundColor: Colors.light.background,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  rankNumber: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  postThumbnail: {
    width: 180,
    height: 120,
    borderRadius: 8,
    marginBottom: 10,
  },
  contentContainer: {
    width: '100%',
    alignItems: 'flex-start',
  },
  postTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.textPrimary,
    marginBottom: 4,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 6,
  },
  username: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  scoreContainer: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  scoreText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  }
});
