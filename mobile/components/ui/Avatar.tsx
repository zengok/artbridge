import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { colors, typography } from '../../src/theme/tokens'

type AvatarSize = 'sm' | 'md' | 'lg'
type AvatarColorScheme = 'accent' | 'gold' | 'muted'

interface AvatarProps {
  initials: string
  size?: AvatarSize
  colorScheme?: AvatarColorScheme
}

const SIZE_MAP: Record<AvatarSize, number> = {
  sm: 28,
  md: 44,
  lg: 64,
}

const FONT_SIZE_MAP: Record<AvatarSize, number> = {
  sm: 11,
  md: 17,
  lg: 24,
}

const BG_MAP: Record<AvatarColorScheme, string> = {
  accent: colors.accent,
  gold:   colors.gold,
  muted:  colors.muted,
}

const TEXT_MAP: Record<AvatarColorScheme, string> = {
  accent: colors.white,
  gold:   colors.white,
  muted:  colors.white,
}

const Avatar: React.FC<AvatarProps> = ({
  initials,
  size = 'md',
  colorScheme = 'accent',
}) => {
  const dim = SIZE_MAP[size]
  const fontSize = FONT_SIZE_MAP[size]
  const bg = BG_MAP[colorScheme]
  const textColor = TEXT_MAP[colorScheme]

  return (
    <View
      style={[
        styles.circle,
        { width: dim, height: dim, borderRadius: dim / 2, backgroundColor: bg },
      ]}
    >
      <Text style={[styles.initials, { fontSize, color: textColor }]}>
        {initials.slice(0, 2).toUpperCase()}
      </Text>
    </View>
  )
}

export default Avatar

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: typography.sansMedium,
    includeFontPadding: false,
  },
})
