import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, TextStyle } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { spacing } from '../../constants/spacing'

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
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      )}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.lg },
  backButton: { marginBottom: spacing.md, alignSelf: 'flex-start' },
  title: { ...(typography.h2 as TextStyle), color: colors.textPrimary },
  subtitle: {
    ...(typography.body1 as TextStyle),
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
})
