import React, { ReactNode, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardTypeOptions,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS, FONT, WEIGHT, RADIUS, SPACE } from '../../constants/theme'

interface AppInputProps {
  label: string
  placeholder?: string
  value: string
  onChangeText: (text: string) => void
  error?: string
  secureTextEntry?: boolean
  keyboardType?: KeyboardTypeOptions
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  editable?: boolean
  autoComplete?: string
  accessibilityHint?: string
  returnKeyType?: 'done' | 'next' | 'search' | 'send' | 'go'
  onSubmitEditing?: () => void
  inputRef?: React.RefObject<TextInput>
}

export default function AppInput({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  leftIcon,
  rightIcon,
  editable = true,
  accessibilityHint,
  returnKeyType,
  onSubmitEditing,
  inputRef,
}: AppInputProps) {
  const [focused, setFocused] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const isSecure = secureTextEntry && !showPassword
  const borderColor = error ? COLORS.error : focused ? COLORS.accent : COLORS.border

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.container, { borderColor }, !editable && styles.disabled]}>
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
        <TextInput
          ref={inputRef}
          style={[styles.input, leftIcon ? styles.inputWithLeft : null]}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={isSecure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityHint={accessibilityHint}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          autoCorrect={false}
        />
        {secureTextEntry ? (
          <TouchableOpacity
            onPress={() => setShowPassword((v) => !v)}
            style={styles.rightIcon}
            accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
        ) : rightIcon ? (
          <View style={styles.rightIcon}>{rightIcon}</View>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: SPACE.md },
  label: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.medium,
    color: COLORS.textSecondary,
    marginBottom: SPACE.xs,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgInput,
    borderWidth: 1.5,
    borderRadius: RADIUS.sm,
    minHeight: 52,
  },
  disabled: { opacity: 0.5 },
  input: {
    flex: 1,
    paddingHorizontal: SPACE.md,
    paddingVertical: 14,
    fontSize: FONT.md,
    color: COLORS.textPrimary,
  },
  inputWithLeft: { paddingLeft: SPACE.sm },
  leftIcon: { paddingLeft: SPACE.md },
  rightIcon: { paddingRight: SPACE.md },
  error: {
    fontSize: FONT.xs,
    color: COLORS.error,
    marginTop: SPACE.xs,
  },
})
