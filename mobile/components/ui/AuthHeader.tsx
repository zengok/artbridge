import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { COLORS, FONT, WEIGHT, SPACE } from '../../constants/theme'

interface AuthHeaderProps {
  title: string
  subtitle?: string
  showBack?: boolean
  onBack?: () => void
}

export default function AuthHeader({ title, subtitle, showBack = true, onBack }: AuthHeaderProps) {
  const router = useRouter()

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else if (router.canGoBack()) {
      router.back()
    }
  }

  return (
    <View style={styles.container}>
      {showBack && (
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backButton}
          accessibilityLabel="Geri git"
          accessibilityRole="button"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      )}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { marginBottom: SPACE.lg },
  backButton: { marginBottom: SPACE.md, alignSelf: 'flex-start' },
  title: {
    fontSize: FONT.xxxl,
    fontWeight: WEIGHT.heavy,
    color: COLORS.textPrimary,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: FONT.md,
    color: COLORS.textSecondary,
    marginTop: SPACE.xs,
  },
})
