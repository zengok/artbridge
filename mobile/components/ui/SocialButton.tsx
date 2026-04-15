import React from 'react'
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../../constants/theme'

interface SocialButtonProps {
  onPress: () => void
  loading?: boolean
}

export default function SocialButton({ onPress, loading = false }: SocialButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel="Google ile devam et"
      style={styles.button}
    >
      {/* Google "G" logo */}
      <View style={styles.logo}>
        <Text style={styles.logoText}>G</Text>
      </View>
      <Text style={styles.label}>Google ile devam et</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bgCard,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingVertical: 13,
    paddingHorizontal: SPACE.lg,
  },
  logo: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    backgroundColor: '#4285F4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACE.sm,
  },
  logoText: {
    color: COLORS.textOnAccent,
    fontSize: FONT.sm,
    fontWeight: WEIGHT.bold,
    lineHeight: 18,
  },
  label: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textPrimary,
  },
})
