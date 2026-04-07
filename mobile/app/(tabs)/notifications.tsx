import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useNotifications, useMarkAllAsRead, useMarkAsRead } from '../../hooks/useNotifications';
import { Colors } from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';

export default function NotificationsScreen() {
  const router = useRouter();
  const { data, fetchNextPage, hasNextPage, refetch, isFetchingNextPage, isLoading } = useNotifications();
  const markAllAsReadMutation = useMarkAllAsRead();
  const markAsReadMutation = useMarkAsRead();

  const notifications = data?.pages.flatMap(page => page.data) || [];

  const handlePress = (item: any) => {
    if (!item.isRead) {
      markAsReadMutation.mutate(item.id);
    }
    
    // Naive navigation based on type
    if (item.referenceId) {
      // In a real app we would navigate to the exact post or user profile
      // For now, we'll just log or route to a dummy /post/[id]
      router.push(`/post/${item.referenceId}` as any);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'LIKE': return <Ionicons name="heart" size={24} color={Colors.light.error} />;
      case 'COMMENT': return <Ionicons name="chatbubble" size={24} color={Colors.light.primary} />;
      case 'FOLLOW': return <Ionicons name="person-add" size={24} color={Colors.light.secondary} />;
      case 'SHARE': return <Ionicons name="share-social" size={24} color="#27AE60" />;
      case 'RANKING': return <Ionicons name="trophy" size={24} color="#F1C40F" />;
      default: return <Ionicons name="notifications" size={24} color={Colors.light.textSecondary} />;
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={[styles.itemContainer, !item.isRead && styles.unreadContainer]}
      onPress={() => handlePress(item)}
    >
      <View style={styles.iconContainer}>
        {item.actor ? (
          <Image source={{ uri: item.actor.avatarUrl || 'https://via.placeholder.com/50' }} style={styles.actorAvatar} />
        ) : (
          getIcon(item.type)
        )}
      </View>
      <View style={styles.contentContainer}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.body}>{item.body}</Text>
        <Text style={styles.time}>{formatDistanceToNow(new Date(item.createdAt), { addSuffix: true, locale: tr })}</Text>
      </View>
      {!item.isRead && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bildirimler</Text>
        <TouchableOpacity onPress={() => markAllAsReadMutation.mutate()}>
          <Text style={styles.markAllRead}>Tümünü Okundu İşaretle</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.light.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} />}
          onEndReached={() => hasNextPage && fetchNextPage()}
          ListFooterComponent={isFetchingNextPage ? <ActivityIndicator style={{ margin: 20 }} /> : null}
          ListEmptyComponent={<Text style={styles.emptyText}>Henüz bildiriminiz yok.</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
  },
  markAllRead: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  itemContainer: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.surface,
    alignItems: 'center',
  },
  unreadContainer: {
    backgroundColor: '#F0F8FF', // Soft blue tint for unread
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  contentContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.light.textPrimary,
    marginBottom: 4,
  },
  body: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginBottom: 6,
  },
  time: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
    marginLeft: 10,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 50,
    color: Colors.light.textSecondary,
    fontSize: 16,
  }
});
