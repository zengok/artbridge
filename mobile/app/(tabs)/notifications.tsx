import { useState, useCallback } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, StatusBar,
} from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { notificationService } from '../../services/notification.service'
import { formatRelativeTime } from '../../utils/time'
import EmptyState from '../../components/ui/EmptyState'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

const NOTIF_ICONS: Record<string, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  LIKE:    { name: 'heart',          color: COLORS.accent  },
  COMMENT: { name: 'chatbubble',     color: COLORS.info    },
  FOLLOW:  { name: 'person-add',     color: COLORS.success },
  SHARE:   { name: 'share-social',   color: COLORS.textSecondary },
  SYSTEM:  { name: 'notifications',  color: COLORS.gold    },
}

interface Notification {
  id: string
  type: string
  title: string
  body: string
  isRead: boolean
  createdAt: string
  actorId?: string
  referenceId?: string
  actor?: { avatarUrl?: string; displayName?: string }
}

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadNotifications = async () => {
    try {
      const result = await notificationService.getNotifications()
      setNotifications(result.data || [])
    } catch (error) {
      if (__DEV__) console.error('[NOTIFS]', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useFocusEffect(useCallback(() => { loadNotifications() }, []))

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead()
      setNotifications((prev: Notification[]) => prev.map((n: Notification) => ({ ...n, isRead: true })))
    } catch (error) {
      if (__DEV__) console.error('[MARK READ]', error)
    }
  }

  const handleNotifPress = (notif: Notification) => {
    if (notif.type === 'LIKE' || notif.type === 'COMMENT' || notif.type === 'SHARE') {
      if (notif.referenceId) router.push(`/post/${notif.referenceId}`)
    } else if (notif.type === 'FOLLOW') {
      if (notif.actorId) router.push(`/user/${notif.actorId}`)
    }
  }

  const hasUnread = notifications.some((n: Notification) => !n.isRead)

  const renderItem = ({ item }: { item: Notification }) => {
    const icon = NOTIF_ICONS[item.type] ?? NOTIF_ICONS.SYSTEM

    return (
      <TouchableOpacity
        style={[styles.notifItem, !item.isRead && styles.unread]}
        onPress={() => handleNotifPress(item)}
        activeOpacity={0.7}
      >
        {/* Avatar + icon badge */}
        <View style={styles.avatarWrap}>
          <Image
            source={
              item.actor?.avatarUrl
                ? { uri: item.actor.avatarUrl }
                : { uri: `https://ui-avatars.com/api/?name=${item.actor?.displayName ?? 'U'}&background=1A1A2E&color=fff&size=80` }
            }
            style={styles.avatar}
            contentFit="cover"
            transition={150}
          />
          <View style={[styles.iconBadge, { backgroundColor: icon.color }]}>
            <Ionicons name={icon.name} size={10} color="#fff" />
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.notifTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
          <Text style={styles.time}>{formatRelativeTime(item.createdAt)}</Text>
        </View>

        {/* Unread dot */}
        {!item.isRead && <View style={styles.dot} />}
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Bildirimler</Text>
        {hasUnread && (
          <TouchableOpacity onPress={handleMarkAllRead} style={styles.markAllBtn}>
            <Ionicons name="checkmark-done-outline" size={16} color={COLORS.accent} />
            <Text style={styles.markAllText}>Tümünü oku</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 60 }} />
      ) : (
        <FlashList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          estimatedItemSize={74}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadNotifications() }}
              tintColor={COLORS.accent}
              colors={[COLORS.accent]}
            />
          }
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
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  title: {
    fontSize: FONT.xl,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  markAllText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.accent,
  },
  listContent: {
    paddingBottom: 60 + SAFE_BOTTOM,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  unread: {
    backgroundColor: COLORS.primaryMid,
  },
  avatarWrap: {
    position: 'relative',
    marginRight: SPACE.md,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
  },
  iconBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.bg,
  },
  content: {
    flex: 1,
  },
  notifTitle: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  notifBody: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  time: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    marginLeft: SPACE.sm,
  },
})
