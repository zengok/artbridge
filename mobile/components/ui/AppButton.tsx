import React, { ReactNode } from 'react'
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../../constants/theme'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

interface AppButtonProps {
  title: string
  onPress: () => void
  variant?: Variant
  size?: Size
  loading?: boolean
  disabled?: boolean
  fullWidth?: boolean
  leftIcon?: ReactNode
  accessibilityLabel?: string
}

const variantStyles: Record<Variant, { container: ViewStyle; text: TextStyle; indicatorColor: string }> = {
  primary: {
    container: { backgroundColor: COLORS.accent, borderWidth: 0 },
    text: { color: COLORS.textOnAccent },
    indicatorColor: COLORS.textOnAccent,
  },
  secondary: {
    container: { backgroundColor: COLORS.bgCard, borderWidth: 1.5, borderColor: COLORS.border },
    text: { color: COLORS.textPrimary },
    indicatorColor: COLORS.textPrimary,
  },
  outline: {
    container: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: COLORS.accent },
    text: { color: COLORS.accent },
    indicatorColor: COLORS.accent,
  },
  ghost: {
    container: { backgroundColor: 'transparent', borderWidth: 0 },
    text: { color: COLORS.accent },
    indicatorColor: COLORS.accent,
  },
}

const sizeStyles: Record<Size, { container: ViewStyle; text: TextStyle }> = {
  sm: {
    container: { paddingVertical: SPACE.xs + 2, paddingHorizontal: SPACE.md },
    text: { fontSize: FONT.sm },
  },
  md: {
    container: { paddingVertical: 14, paddingHorizontal: SPACE.lg },
    text: { fontSize: FONT.md },
  },
  lg: {
    container: { paddingVertical: 16, paddingHorizontal: SPACE.xl },
    text: { fontSize: FONT.md + 2 },
  },
}

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  accessibilityLabel,
}: AppButtonProps) {
  const isDisabled = disabled || loading
  const vStyle = variantStyles[variant]

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      style={[
        styles.base,
        vStyle.container,
        sizeStyles[size].container,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={vStyle.indicatorColor} size="small" />
      ) : (
        <>
          {leftIcon}
          <Text
            style={[
              styles.text,
              vStyle.text,
              sizeStyles[size].text,
              leftIcon ? styles.textWithIcon : null,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
  },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.5 },
  text: {
    fontWeight: WEIGHT.semibold,
  },
  textWithIcon: { marginLeft: SPACE.sm },
})
