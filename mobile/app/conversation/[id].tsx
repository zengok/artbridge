/**
 * conversation/[id].tsx — DM sohbet ekranı
 * - Mesaj listesi (FlashList, ters sıra — en yeni altta)
 * - Mesaj gönderme alanı (KeyboardAvoidingView)
 * - 5 saniyelik polling (focus süresince)
 * - Okundu işaretleme (ekran açıldığında + yeni mesajda)
 */
import { useState, useRef, useCallback, useEffect } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
  StatusBar, Keyboard,
} from 'react-native'
import { FlashList, FlashListRef } from '@shopify/flash-list'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import api from '../../services/api'
import { useAuthStore } from '../../store/authStore'
import { formatRelativeTime } from '../../utils/time'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

// ── Types ─────────────────────────────────────────────────────────────────────
interface Message {
  id: string
  content: string
  mediaUrl?: string | null
  isRead: boolean
  createdAt: string
  sender: {
    id: string
    username: string
    displayName: string
    avatarUrl?: string | null
  }
}

interface OtherUser {
  id: string
  username: string
  displayName: string
  avatarUrl?: string | null
}

// ── Mesaj Baloncuğu ───────────────────────────────────────────────────────────
function MessageBubble({ msg, isMine }: { msg: Message; isMine: boolean }) {
  return (
    <View style={[styles.bubbleRow, isMine && styles.bubbleRowMine]}>
      {!isMine && (
        <Image
          source={
            msg.sender.avatarUrl
              ? { uri: msg.sender.avatarUrl }
              : { uri: `https://ui-avatars.com/api/?name=${msg.sender.displayName}&background=1A1A2E&color=fff&size=60` }
          }
          style={styles.bubbleAvatar}
          contentFit="cover"
          transition={150}
        />
      )}

      <View style={[styles.bubbleWrap, isMine && styles.bubbleWrapMine]}>
        <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
          <Text style={[styles.bubbleText, isMine && styles.bubbleTextMine]}>
            {msg.content}
          </Text>
        </View>
        <View style={[styles.bubbleMeta, isMine && styles.bubbleMetaMine]}>
          <Text style={styles.bubbleTime}>{formatRelativeTime(msg.createdAt)}</Text>
          {isMine && (
            <Ionicons
              name={msg.isRead ? 'checkmark-done' : 'checkmark'}
              size={12}
              color={msg.isRead ? COLORS.accent : COLORS.textMuted}
              style={{ marginLeft: 3 }}
            />
          )}
        </View>
      </View>
    </View>
  )
}

// ── Ana Ekran ─────────────────────────────────────────────────────────────────
export default function ConversationScreen() {
  const { id: conversationId } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { user: me } = useAuthStore()

  const [messages, setMessages] = useState<Message[]>([])
  const [otherUser, setOtherUser] = useState<OtherUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)

  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)

  const listRef = useRef<FlashListRef<Message>>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Mesajları yükle ─────────────────────────────────────────────────────────
  const loadMessages = useCallback(async (cursor?: string) => {
    if (!conversationId) return
    try {
      if (!cursor) setLoading(true)
      else setLoadingMore(true)

      const params = new URLSearchParams()
      if (cursor) params.append('cursor', cursor)
      params.append('limit', '30')

      const res = await api.get(`/messages/conversations/${conversationId}?${params}`)
      const data = res.data?.data ?? res.data

      const newMessages: Message[] = data.items ?? []
      const fetchedOther = data.otherUser ?? null

      if (cursor) {
        // Sayfalama: eski mesajları üste ekle
        setMessages((prev) => [...newMessages, ...prev])
      } else {
        setMessages(newMessages)
        if (fetchedOther) setOtherUser(fetchedOther)
      }

      setNextCursor(data.nextCursor ?? null)
      setHasMore(data.hasMore ?? false)
    } catch (err) {
      if (__DEV__) console.error('[CONV LOAD]', err)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [conversationId])

  // ── Polling: 5 saniyede bir yeni mesajları çek ──────────────────────────────
  const startPolling = useCallback(() => {
    if (pollingRef.current) clearInterval(pollingRef.current)
    pollingRef.current = setInterval(async () => {
      if (!conversationId) return
      try {
        const res = await api.get(`/messages/conversations/${conversationId}?limit=30`)
        const data = res.data?.data ?? res.data
        const fresh: Message[] = data.items ?? []
        setMessages((prev) => {
          if (prev.length === 0) return fresh
          const newestId = prev[prev.length - 1]?.id
          const newOnes = fresh.filter(
            (m) => !prev.some((p) => p.id === m.id)
          )
          return newOnes.length > 0 ? [...prev, ...newOnes] : prev
        })
      } catch { /* sessizce geç */ }
    }, 5000)
  }, [conversationId])

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
      pollingRef.current = null
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      loadMessages()
      startPolling()
      return () => stopPolling()
    }, [loadMessages, startPolling, stopPolling])
  )

  // ── Mesaj gönder ────────────────────────────────────────────────────────────
  const handleSend = async () => {
    const text = inputText.trim()
    if (!text || sending) return
    setInputText('')
    setSending(true)
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)

    // Optimistic update
    const tempId = `temp_${Date.now()}`
    const optimistic: Message = {
      id: tempId,
      content: text,
      isRead: false,
      createdAt: new Date().toISOString(),
      sender: {
        id: me?.id ?? '',
        username: me?.username ?? '',
        displayName: me?.displayName ?? '',
        avatarUrl: me?.avatarUrl,
      },
    }
    setMessages((prev) => [...prev, optimistic])
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100)

    try {
      const res = await api.post(`/messages/conversations/${conversationId}/send`, {
        content: text,
      })
      const sent: Message = res.data?.data?.message ?? optimistic
      // Geçici mesajı gerçek mesajla değiştir
      setMessages((prev) => prev.map((m) => (m.id === tempId ? sent : m)))
    } catch {
      // Gönderme başarısız: optimistic mesajı kaldır
      setMessages((prev) => prev.filter((m) => m.id !== tempId))
      setInputText(text) // input'a geri koy
    } finally {
      setSending(false)
    }
  }

  // ── Yukarı kaydırınca daha eski mesajları yükle ─────────────────────────────
  const handleLoadMore = () => {
    if (!hasMore || loadingMore || !nextCursor) return
    loadMessages(nextCursor)
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <View style={styles.headerAvatarPlaceholder} />
            <View style={styles.headerNamePlaceholder} />
          </View>
          <View style={{ width: 36 }} />
        </View>
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 60 }} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerCenter}
          onPress={() => otherUser && router.push(`/user/${otherUser.id}` as any)}
          activeOpacity={0.7}
        >
          <Image
            source={
              otherUser?.avatarUrl
                ? { uri: otherUser.avatarUrl }
                : { uri: `https://ui-avatars.com/api/?name=${otherUser?.displayName ?? 'U'}&background=1A1A2E&color=fff&size=80` }
            }
            style={styles.headerAvatar}
            contentFit="cover"
            transition={150}
          />
          <View>
            <Text style={styles.headerName}>{otherUser?.displayName}</Text>
            <Text style={styles.headerUsername}>@{otherUser?.username}</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          hitSlop={8}
          onPress={() =>
            Alert.alert('Seçenekler', '', [
              { text: 'Kullanıcıyı Engelle', style: 'destructive', onPress: () => {} },
              { text: 'Şikayet Et', style: 'destructive', onPress: () => {} },
              { text: 'İptal', style: 'cancel' },
            ])
          }
        >
          <Ionicons name="ellipsis-horizontal" size={22} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* ── Mesaj Listesi ── */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <FlashList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          estimatedItemSize={64}
          renderItem={({ item }) => (
            <MessageBubble
              msg={item}
              isMine={item.sender.id === me?.id}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
          onStartReached={handleLoadMore}
          onStartReachedThreshold={0.2}
          ListHeaderComponent={
            loadingMore ? (
              <ActivityIndicator color={COLORS.accent} style={{ marginVertical: SPACE.md }} />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              {otherUser?.avatarUrl ? (
                <Image
                  source={{ uri: otherUser.avatarUrl }}
                  style={styles.emptyChatAvatar}
                  contentFit="cover"
                />
              ) : null}
              <Text style={styles.emptyChatName}>{otherUser?.displayName}</Text>
              <Text style={styles.emptyChatHint}>
                Bir merhaba ile başla 👋
              </Text>
            </View>
          }
        />

        {/* ── Input Bar ── */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            placeholder="Bir mesaj yaz..."
            placeholderTextColor={COLORS.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={2000}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            blurOnSubmit={false}
          />
          <TouchableOpacity
            onPress={handleSend}
            disabled={!inputText.trim() || sending}
            style={[
              styles.sendBtn,
              (!inputText.trim() || sending) && styles.sendBtnDisabled,
            ]}
            activeOpacity={0.8}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={18} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACE.md,
    gap: SPACE.sm,
  },
  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  headerAvatarPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.borderLight,
  },
  headerNamePlaceholder: {
    width: 100,
    height: 14,
    borderRadius: 4,
    backgroundColor: COLORS.borderLight,
    marginLeft: SPACE.sm,
  },
  headerName: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  headerUsername: {
    fontSize: FONT.xs,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  listContent: {
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.md,
  },
  // ── Baloncuklar ──
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: SPACE.sm,
  },
  bubbleRowMine: {
    flexDirection: 'row-reverse',
  },
  bubbleAvatar: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    marginRight: SPACE.sm,
    backgroundColor: COLORS.border,
  },
  bubbleWrap: {
    maxWidth: '75%',
    alignItems: 'flex-start',
  },
  bubbleWrapMine: {
    alignItems: 'flex-end',
  },
  bubble: {
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm + 2,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bgCard,
    borderBottomLeftRadius: 4,
  },
  bubbleMine: {
    backgroundColor: COLORS.accent,
    borderBottomLeftRadius: RADIUS.lg,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {},
  bubbleText: {
    fontSize: FONT.sm,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  bubbleTextMine: {
    color: '#fff',
  },
  bubbleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
    marginLeft: 2,
  },
  bubbleMetaMine: {
    flexDirection: 'row-reverse',
    marginLeft: 0,
    marginRight: 2,
  },
  bubbleTime: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  // ── Boş durum ──
  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    gap: SPACE.md,
  },
  emptyChatAvatar: {
    width: 72,
    height: 72,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    borderWidth: 3,
    borderColor: COLORS.accent,
  },
  emptyChatName: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  emptyChatHint: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
  },
  // ── Input bar ──
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SPACE.md,
    paddingTop: SPACE.sm,
    paddingBottom: Platform.OS === 'ios' ? SAFE_BOTTOM : SPACE.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    backgroundColor: COLORS.bg,
    gap: SPACE.sm,
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm + 2,
    fontSize: FONT.sm,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: COLORS.border,
    opacity: 0.6,
  },
})
