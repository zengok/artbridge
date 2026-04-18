import { useCallback, useMemo, useRef, useState } from 'react'
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform,
} from 'react-native'
import BottomSheet, { BottomSheetBackdrop, BottomSheetFlatList } from '@gorhom/bottom-sheet'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { usePostComments, useCreateComment, useDeleteComment } from '../hooks/useComments'
import { useMyProfile } from '../hooks/useUser'
import CommentItem from './CommentItem'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../constants/theme'
import api from '../services/api'

interface CommentSectionProps {
  postId: string
  isVisible: boolean
  onClose: () => void
}

export default function CommentSection({ postId, isVisible, onClose }: CommentSectionProps) {
  const bottomSheetRef = useRef<BottomSheet>(null)
  const snapPoints = useMemo(() => ['60%', '90%'], [])

  const { data: currentUser } = useMyProfile()
  const { data: commentsData, fetchNextPage, hasNextPage, isLoading } = usePostComments(postId)
  const createCommentMutation = useCreateComment(postId)
  const deleteCommentMutation = useDeleteComment(postId)

  const [inputText, setInputText] = useState('')
  const [replyingTo, setReplyingTo] = useState<any>(null)

  const handleSheetChanges = useCallback((index: number) => {
    if (index === -1) onClose()
  }, [onClose])

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />
    ),
    []
  )

  if (!isVisible) return null

  const handleReply = (comment: any) => {
    setReplyingTo(comment)
    setInputText(`@${comment.user.username} `)
  }

  const handleCancelReply = () => {
    setReplyingTo(null)
    setInputText('')
  }

  const handleSubmit = async () => {
    if (inputText.trim().length === 0) return
    const parentId = replyingTo ? (replyingTo.parentId || replyingTo.id) : undefined
    await createCommentMutation.mutateAsync({ content: inputText.trim(), parentId })
    setInputText('')
    setReplyingTo(null)
  }

  const handleDelete = (commentId: string) => {
    deleteCommentMutation.mutate(commentId)
  }

  const handleReport = async (commentId: string) => {
    try {
      await api.post(`/comments/${commentId}/report`, { reason: 'SPAM' })
      alert('Yorum raporlandı')
    } catch {
      alert('Raporlanamadı')
    }
  }

  const comments = commentsData?.pages.flatMap((p: any) => p.data) ?? []

  const renderItem = ({ item }: { item: any }) => (
    <View>
      <CommentItem
        comment={item}
        onReply={handleReply}
        onDelete={handleDelete}
        onReport={handleReport}
        currentUserId={currentUser?.id}
      />
      {item.replies?.map((reply: any) => (
        <CommentItem
          key={reply.id}
          comment={reply}
          isReply
          onReply={handleReply}
          onDelete={handleDelete}
          onReport={handleReport}
          currentUserId={currentUser?.id}
        />
      ))}
      {item.replyCount > 3 && (
        <TouchableOpacity style={styles.viewMoreReplies}>
          <Text style={styles.viewMoreRepliesText}>Tüm {item.replyCount} yanıtı gör</Text>
        </TouchableOpacity>
      )}
    </View>
  )

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={0}
      snapPoints={snapPoints}
      onChange={handleSheetChanges}
      backdropComponent={renderBackdrop}
      enablePanDownToClose
      backgroundStyle={styles.sheetBg}
      handleIndicatorStyle={styles.handle}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Yorumlar{comments.length > 0 ? ` (${comments.length})` : ''}
        </Text>
      </View>

      <BottomSheetFlatList
        data={comments}
        keyExtractor={(i: any) => i.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        onEndReached={() => hasNextPage && fetchNextPage()}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {isLoading ? 'Yükleniyor...' : 'Henüz yorum yok. İlk yorumu sen yap!'}
          </Text>
        }
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputContainer}>
          {replyingTo && (
            <View style={styles.replyIndicator}>
              <Text style={styles.replyIndicatorText}>↩ {replyingTo.user.displayName} kullanıcısına yanıt</Text>
              <TouchableOpacity onPress={handleCancelReply}>
                <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          )}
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
              style={[styles.sendBtn, (inputText.trim().length === 0 || createCommentMutation.isPending) && styles.sendBtnDisabled]}
              onPress={handleSubmit}
              disabled={inputText.trim().length === 0 || createCommentMutation.isPending}
            >
              <Ionicons name="send" size={16} color={COLORS.textOnAccent} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </BottomSheet>
  )
}

const styles = StyleSheet.create({
  sheetBg: { backgroundColor: COLORS.bgCard },
  handle: { backgroundColor: COLORS.border, width: 36 },
  header: {
    alignItems: 'center',
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerTitle: {
    fontWeight: WEIGHT.bold,
    fontSize: FONT.md,
    color: COLORS.textPrimary,
  },
  listContent: { paddingBottom: SPACE.xl },
  viewMoreReplies: { marginLeft: 66, paddingVertical: SPACE.xs },
  viewMoreRepliesText: {
    color: COLORS.accent,
    fontWeight: WEIGHT.semibold,
    fontSize: FONT.sm,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: COLORS.textMuted,
    fontSize: FONT.sm,
  },
  inputContainer: {
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    backgroundColor: COLORS.bgCard,
  },
  replyIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bgInput,
    padding: SPACE.sm,
    borderRadius: RADIUS.sm,
    marginBottom: SPACE.sm,
  },
  replyIndicatorText: {
    fontSize: FONT.xs,
    color: COLORS.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACE.sm,
  },
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    marginBottom: SPACE.xs,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACE.md,
    paddingTop: SPACE.sm + 2,
    paddingBottom: SPACE.sm + 2,
    fontSize: FONT.sm,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
})
