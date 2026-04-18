import React from 'react'
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native'
import { colors, radius, typography } from '../../src/theme/tokens'

interface ButtonProps {
  variant?: 'primary' | 'outline' | 'ghost'
  label: string
  onPress: () => void
  fullWidth?: boolean
  loading?: boolean
  disabled?: boolean
}

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  label,
  onPress,
  fullWidth = false,
  loading = false,
  disabled = false,
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'outline' && styles.outline,
        variant === 'ghost'   && styles.ghost,
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled || loading}
    >
      {loading
        ? <ActivityIndicator color={variant === 'primary' ? colors.cream : colors.ink} size="small" />
        : (
          <Text style={[
            styles.text,
            variant === 'primary' && styles.textPrimary,
            variant === 'outline' && styles.textOutline,
            variant === 'ghost'   && styles.textGhost,
          ]}>
            {label}
          </Text>
        )
      }
    </TouchableOpacity>
  )
}

export default Button

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primary: {
    backgroundColor: colors.ink,
  },
  outline: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.ink,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.45,
  },
  text: {
    fontFamily: typography.sansMedium,
    fontSize: 14,
  },
  textPrimary: {
    color: colors.cream,
  },
  textOutline: {
    color: colors.ink,
  },
  textGhost: {
    color: colors.muted,
  },
})
