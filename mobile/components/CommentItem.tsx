import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native'
import { Image } from 'expo-image'
import { formatRelativeTime } from '../utils/time'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../constants/theme'

interface CommentItemProps {
  comment: any
  onReply: (comment: any) => void
  onDelete?: (commentId: string) => void
  onReport?: (commentId: string) => void
  currentUserId?: string
  isReply?: boolean
}

export default function CommentItem({
  comment,
  onReply,
  onDelete,
  onReport,
  currentUserId,
  isReply = false,
}: CommentItemProps) {
  const handleLongPress = () => {
    if (comment.userId === currentUserId && onDelete) {
      Alert.alert('Yorumu Sil', 'Bu yorumu silmek istediğinize emin misiniz?', [
        { text: 'İptal', style: 'cancel' },
        { text: 'Sil', style: 'destructive', onPress: () => onDelete(comment.id) },
      ])
    } else if (onReport) {
      Alert.alert('Yorum Seçenekleri', 'Bu yorumla ilgili işlem yapın.', [
        { text: 'İptal', style: 'cancel' },
        { text: 'Raporla', style: 'destructive', onPress: () => onReport(comment.id) },
      ])
    }
  }

  return (
    <TouchableOpacity
      style={[styles.container, isReply && styles.replyContainer]}
      onLongPress={handleLongPress}
      delayLongPress={500}
    >
      <Image
        source={{
          uri:
            comment.user.avatarUrl ||
            `https://ui-avatars.com/api/?name=${comment.user.displayName}&background=1A1A2E&color=fff&size=80`,
        }}
        style={[styles.avatar, isReply && styles.replyAvatar]}
        contentFit="cover"
        transition={200}
      />
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.displayName}>{comment.user.displayName}</Text>
          <Text style={styles.time}>{formatRelativeTime(comment.createdAt)}</Text>
        </View>
        <Text style={[styles.text, isReply && styles.replyText]}>{comment.content}</Text>
        <TouchableOpacity style={styles.replyBtn} onPress={() => onReply(comment)}>
          <Text style={styles.replyBtnText}>↩ Yanıtla</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: SPACE.md,
    paddingHorizontal: SPACE.lg,
  },
  replyContainer: {
    marginLeft: 36,
    paddingVertical: SPACE.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    marginRight: SPACE.md,
    backgroundColor: COLORS.border,
  },
  replyAvatar: {
    width: 28,
    height: 28,
  },
  content: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACE.xs,
    gap: SPACE.sm,
  },
  displayName: {
    fontWeight: WEIGHT.semibold,
    fontSize: FONT.sm,
    color: COLORS.textPrimary,
  },
  time: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
  },
  text: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACE.xs,
    lineHeight: 20,
  },
  replyText: {
    fontSize: FONT.xs,
  },
  replyBtn: {
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  replyBtnText: {
    fontSize: FONT.xs,
    color: COLORS.accent,
    fontWeight: WEIGHT.medium,
  },
})
