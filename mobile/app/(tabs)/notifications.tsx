import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, Image, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { notificationService } from '../../services/notification.service';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '../../constants/theme';
import { formatRelativeTime } from '../../utils/time';
import EmptyState from '../../components/ui/EmptyState';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const loadNotifications = async () => {
    try {
      const result = await notificationService.getNotifications();
      setNotifications(result.data || []);
    } catch (error) {
      console.error('[NOTIFS]', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
  
  useFocusEffect(useCallback(() => { loadNotifications(); }, []));
  
  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('[MARK READ]', error);
    }
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Bildirimler</Text>
        {notifications.some((n) => !n.isRead) && (
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markAll}>Tümünü Oku</Text>
          </TouchableOpacity>
        )}
      </View>
      
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadNotifications(); }}
              tintColor={COLORS.primary}
            />
          }
          contentContainerStyle={notifications.length === 0 && { flex: 1 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={[styles.notifItem, !item.isRead && styles.unread]}>
              <Image
                source={{
                  uri: item.actor?.avatarUrl || `https://i.pravatar.cc/150?u=${item.actorId}`,
                }}
                style={styles.avatar}
              />
              <View style={styles.content}>
                <Text style={styles.notifTitle}>{item.title}</Text>
                <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
                <Text style={styles.time}>{formatRelativeTime(item.createdAt)}</Text>
              </View>
              {!item.isRead && <View style={styles.dot} />}
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="🔔"
              title="Henüz bildirimin yok"
              message="Beğeni, yorum ve takip bildirimlerin burada görünecek"
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { ...TYPOGRAPHY.h2 },
  markAll: { color: COLORS.primary, fontWeight: '600', fontSize: 14 },
  notifItem: {
    flexDirection: 'row',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    alignItems: 'center',
  },
  unread: { backgroundColor: COLORS.infoLight },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.borderLight },
  content: { flex: 1, marginLeft: SPACING.md },
  notifTitle: { ...TYPOGRAPHY.bodyBold, fontSize: 14 },
  notifBody: { ...TYPOGRAPHY.caption, marginTop: 2 },
  time: { ...TYPOGRAPHY.small, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
});
