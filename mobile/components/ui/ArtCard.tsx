import React from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, radius, spacing, typography } from '../../src/theme/tokens'
import Avatar from './Avatar'
import { CardTitle, Caption, Label } from './Typography'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ArtCardProps {
  title: string
  authorName: string
  authorInitials: string
  categoryLabel: string
  mediaColor: string
  likeCount: number
  commentCount: number
  onPress: () => void
  onLike: () => void
  onSave: () => void
  onComment?: () => void
}

// ─── Category icon map ────────────────────────────────────────────────────────

type IoniconsName = React.ComponentProps<typeof Ionicons>['name']

const CATEGORY_ICON: Record<string, IoniconsName> = {
  MUZIK:     'musical-notes-outline',
  TIYATRO:   'easel-outline',
  RESIM:     'color-palette-outline',
  DANS:      'body-outline',
  EDEBIYAT:  'book-outline',
  FOTOGRAF:  'camera-outline',
  DIGER:     'sparkles-outline',
}

// ─── Component ────────────────────────────────────────────────────────────────

const ArtCard: React.FC<ArtCardProps> = ({
  title,
  authorName,
  authorInitials,
  categoryLabel,
  mediaColor,
  likeCount,
  commentCount,
  onPress,
  onLike,
  onSave,
  onComment,
}) => {
  const icon: IoniconsName = CATEGORY_ICON[categoryLabel] ?? 'sparkles-outline'

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.88}>
      {/* Media area */}
      <View style={[styles.media, { backgroundColor: mediaColor }]}>
        {/* Category badge */}
        <View style={styles.categoryBadge}>
          <Ionicons name={icon} size={14} color={colors.ink} />
          <Text style={styles.categoryText}>{categoryLabel}</Text>
        </View>
        {/* Art icon watermark */}
        <View style={styles.iconWatermark}>
          <Ionicons name={icon} size={52} color={colors.ink} style={{ opacity: 0.12 }} />
        </View>
      </View>

      {/* Card body */}
      <View style={styles.body}>
        {/* Author row */}
        <View style={styles.authorRow}>
          <Avatar initials={authorInitials} size="sm" colorScheme="muted" />
          <Caption style={styles.authorName}>{authorName}</Caption>
        </View>

        {/* Title */}
        <CardTitle style={styles.title} numberOfLines={2}>{title}</CardTitle>

        {/* Action row */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.action} onPress={onLike} hitSlop={8}>
            <Ionicons name="heart-outline" size={16} color={colors.muted} />
            <Caption>{likeCount}</Caption>
          </TouchableOpacity>
          <TouchableOpacity style={styles.action} onPress={onComment} hitSlop={8}>
            <Ionicons name="chatbubble-outline" size={16} color={colors.muted} />
            <Caption>{commentCount}</Caption>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionRight} onPress={onSave} hitSlop={8}>
            <Ionicons name="bookmark-outline" size={16} color={colors.muted} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  )
}

export default ArtCard

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  media: {
    aspectRatio: 4 / 3,
    position: 'relative',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  categoryBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryText: {
    fontFamily: typography.sansMedium,
    fontSize: 10,
    color: colors.ink,
    letterSpacing: 0.6,
  },
  iconWatermark: {
    position: 'absolute',
    bottom: spacing.md,
    right: spacing.md,
  },
  body: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  authorName: {
    flex: 1,
  },
  title: {
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: 2,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionRight: {
    marginLeft: 'auto',
  },
})
