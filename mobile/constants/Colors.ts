// Flat color palette — used throughout auth screens and UI components
export const colors = {
  primary: '#1A5276',
  primaryLight: '#2E86C1',
  primaryDark: '#154360',
  accent: '#E67E22',
  accentLight: '#F0A349',
  accentDark: '#CA6F1E',
  background: '#FAFAFA',
  surface: '#FFFFFF',
  border: '#E8ECF0',
  textPrimary: '#1A1A2E',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  error: '#E74C3C',
  success: '#27AE60',
  warning: '#F39C12',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.5)',
} as const

export type ColorKey = keyof typeof colors

// Legacy alias — keeps existing imports working
export const Colors = {
  light: {
    primary: colors.primary,
    secondary: colors.primaryLight,
    accent: colors.accent,
    background: colors.surface,
    surface: colors.background,
    textPrimary: colors.textPrimary,
    textSecondary: colors.textSecondary,
    text: colors.textPrimary,
    error: colors.error,
    success: colors.success,
    tabIconDefault: colors.textMuted,
    tabIconSelected: colors.primary,
    tint: colors.primary,
    border: colors.border,
  },
  dark: {
    primary: '#2E86C1',
    secondary: '#1A5276',
    accent: '#F39C12',
    background: '#1A1A1A',
    surface: '#2C2C2C',
    textPrimary: '#F8F9FA',
    textSecondary: '#BDC3C7',
    text: '#F8F9FA',
    error: '#E74C3C',
    success: '#27AE60',
    tabIconDefault: '#BDC3C7',
    tabIconSelected: '#2E86C1',
    tint: '#2E86C1',
    border: '#2C2C2C',
  },
}

export default Colors
