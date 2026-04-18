import { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, StatusBar,
} from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../services/api'
import { formatRelativeTime } from '../utils/time'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../constants/theme'

interface Conversation {
  id: string
  otherUser: {
    id: string
    username: string
    displayName: string
    avatarUrl?: string
  }
  lastMessage?: string
  lastMessageAt?: string
  unreadCount: number
}

export default function MessagesScreen() {
  const router = useRouter()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadConversations = async () => {
    try {
      const response = await api.get('/messages/conversations')
      setConversations(response.data.data.items ?? [])
    } catch (err) {
      if (__DEV__) console.error('[MESSAGES]', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useFocusEffect(useCallback(() => { loadConversations() }, []))

  const renderItem = ({ item }: { item: Conversation }) => (
    <TouchableOpacity
      style={styles.convItem}
      activeOpacity={0.7}
      onPress={() => router.push(`/conversation/${item.id}` as any)}
    >
      <View style={styles.avatarWrap}>
        <Image
          source={
            item.otherUser?.avatarUrl
              ? { uri: item.otherUser.avatarUrl }
              : { uri: `https://ui-avatars.com/api/?name=${item.otherUser?.displayName ?? 'U'}&background=1A1A2E&color=fff&size=80` }
          }
          style={styles.avatar}
          contentFit="cover"
          transition={150}
        />
        {item.unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.unreadCount}</Text>
          </View>
        )}
      </View>

      <View style={styles.convContent}>
        <View style={styles.convTop}>
          <Text style={styles.convName} numberOfLines={1}>
            {item.otherUser?.displayName}
          </Text>
          {item.lastMessageAt && (
            <Text style={styles.convTime}>
              {formatRelativeTime(item.lastMessageAt)}
            </Text>
          )}
        </View>
        <Text
          style={[styles.convLast, item.unreadCount > 0 && styles.convLastUnread]}
          numberOfLines={1}
        >
          {item.lastMessage ?? 'Henüz mesaj yok'}
        </Text>
      </View>
    </TouchableOpacity>
  )

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Mesajlar</Text>
        <View style={{ width: 36 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 60 }} />
      ) : (
        <FlashList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          estimatedItemSize={74}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadConversations() }}
              tintColor={COLORS.accent}
              colors={[COLORS.accent]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={52} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Henüz mesajın yok</Text>
              <Text style={styles.emptySubtitle}>
                Bir sanatçıya mesaj atmak için profillerine git
              </Text>
            </View>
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
  backBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
  },
  title: {
    fontSize: FONT.xl,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  listContent: {
    paddingBottom: SAFE_BOTTOM + SPACE.xl,
  },
  convItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: SPACE.md,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.full,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: COLORS.bg,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: WEIGHT.bold,
    color: COLORS.textOnAccent,
  },
  convContent: {
    flex: 1,
  },
  convTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  convName: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
    flex: 1,
  },
  convTime: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginLeft: SPACE.sm,
  },
  convLast: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
  },
  convLastUnread: {
    color: COLORS.textPrimary,
    fontWeight: WEIGHT.semibold,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: SPACE.xl,
  },
  emptyTitle: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
})
