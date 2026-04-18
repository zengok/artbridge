import { forwardRef, useCallback, useMemo, useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal, BottomSheetFlatList, BottomSheetBackdrop, BottomSheetBackdropProps } from '@gorhom/bottom-sheet'
import { postService } from '../services/post.service'
import { useAuthStore } from '../store/authStore'
import { formatRelativeTime } from '../utils/time'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../constants/theme'

interface CommentSheetProps {
  postId: string | null
  onCommentAdded?: () => void
}

export const CommentSheet = forwardRef<BottomSheetModal, CommentSheetProps>(
  ({ postId, onCommentAdded }, ref) => {
    const [comments, setComments] = useState<Array<{
      id: string;
      content: string;
      user: { id: string; displayName: string; avatarUrl?: string };
      createdAt: string;
    }>>([])
    const [loading, setLoading] = useState(false)
    const [inputText, setInputText] = useState('')
    const [sending, setSending] = useState(false)
    const currentUser = useAuthStore((state) => state.user)

    const snapPoints = useMemo(() => ['60%', '90%'], [])

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
        />
      ),
      []
    )

    const loadComments = async () => {
      if (!postId) return
      try {
        setLoading(true)
        const result = await postService.getComments(postId)
        setComments(result.data || [])
      } catch (error) {
        if (__DEV__) console.error('[COMMENTS] Load error:', error)
      } finally {
        setLoading(false)
      }
    }

    // postId değiştiğinde önceki yorumları temizle
    useEffect(() => {
      setComments([])
      if (postId) loadComments()
    }, [postId])

    const handleSend = async () => {
      if (!inputText.trim() || !postId || sending) return
      try {
        setSending(true)
        const newComment = await postService.createComment(postId, inputText.trim())
        setComments((prev) => [newComment, ...prev])
        setInputText('')
        onCommentAdded?.()
      } catch (error: unknown) {
        const msg = (error as { response?: { data?: { error?: string } } }).response?.data?.error;
        Alert.alert('Hata', msg || 'Yorum eklenemedi')
      } finally {
        setSending(false)
      }
    }

    const handleDelete = async (commentId: string) => {
      Alert.alert('Yorumu sil', 'Bu yorumu silmek istediğinize emin misiniz?', [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await postService.deleteComment(commentId)
              setComments((prev) => prev.filter((c) => c.id !== commentId))
            } catch {
              Alert.alert('Hata', 'Yorum silinemedi')
            }
          },
        },
      ])
    }

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        enablePanDownToClose
        backgroundStyle={styles.sheetBg}
        handleIndicatorStyle={styles.handle}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              Yorumlar{comments.length > 0 ? ` (${comments.length})` : ''}
            </Text>
          </View>

          {/* Liste */}
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.accent} style={{ marginTop: 40 }} />
          ) : (
            <BottomSheetFlatList
              data={comments}
              keyExtractor={(item) => item.id}
              removeClippedSubviews
              maxToRenderPerBatch={5}
              renderItem={({ item }) => (
                <View style={styles.commentItem}>
                  <Image
                    source={{
                      uri:
                        item.user.avatarUrl ||
                        `https://ui-avatars.com/api/?name=${item.user.displayName}&background=1A1A2E&color=fff&size=80`,
                    }}
                    style={styles.avatar}
                    contentFit="cover"
                    transition={200}
                  />
                  <View style={styles.commentContent}>
                    <View style={styles.commentHeader}>
                      <Text style={styles.displayName}>{item.user.displayName}</Text>
                      <Text style={styles.time}>{formatRelativeTime(item.createdAt)}</Text>
                    </View>
                    <Text style={styles.commentText}>{item.content}</Text>
                    {item.user.id === currentUser?.id && (
                      <TouchableOpacity onPress={() => handleDelete(item.id)} hitSlop={8}>
                        <Text style={styles.deleteBtn}>Sil</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Ionicons name="chatbubble-outline" size={48} color={COLORS.textMuted} />
                  <Text style={styles.emptyText}>Henüz yorum yok</Text>
                  <Text style={styles.emptySubtext}>İlk yorumu sen yap!</Text>
                </View>
              }
            />
          )}

          {/* Input */}
          <View style={styles.inputRow}>
            <Image
              source={{
                uri:
                  currentUser?.avatarUrl ||
                  `https://ui-avatars.com/api/?name=${currentUser?.displayName ?? 'U'}&background=1A1A2E&color=fff&size=80`,
              }}
              style={styles.inputAvatar}
              contentFit="cover"
            />
            <TextInput
              style={styles.input}
              placeholder="Yorum yaz..."
              placeholderTextColor={COLORS.textMuted}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!inputText.trim() || sending) && styles.sendBtnDisabled]}
              onPress={handleSend}
              disabled={!inputText.trim() || sending}
            >
              {sending ? (
                <ActivityIndicator color={COLORS.textOnAccent} size="small" />
              ) : (
                <Ionicons name="send" size={18} color={COLORS.textOnAccent} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetModal>
    )
  }
)

const styles = StyleSheet.create({
  sheetBg: {
    backgroundColor: COLORS.bgCard,
  },
  handle: {
    backgroundColor: COLORS.border,
    width: 36,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bgCard,
  },
  header: {
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  listContent: {
    padding: SPACE.lg,
    paddingBottom: SPACE.xl,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: SPACE.lg,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
  },
  commentContent: {
    flex: 1,
    marginLeft: SPACE.md,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginBottom: 2,
  },
  displayName: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
  time: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
  },
  commentText: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  deleteBtn: {
    fontSize: FONT.xs,
    color: COLORS.error,
    marginTop: SPACE.xs,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: SPACE.md,
  },
  emptyText: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACE.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    gap: SPACE.sm,
    backgroundColor: COLORS.bgCard,
  },
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm + 2,
    fontSize: FONT.sm,
    color: COLORS.textPrimary,
    maxHeight: 100,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
})
