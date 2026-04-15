import React, { ReactNode } from 'react'
import {
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  StyleSheet,
  ViewStyle,
} from 'react-native'
import { COLORS, SPACE } from '../../constants/theme'

interface KeyboardAvoidingWrapperProps {
  children: ReactNode
  style?: ViewStyle
  contentContainerStyle?: ViewStyle
}

export default function KeyboardAvoidingWrapper({
  children,
  style,
  contentContainerStyle,
}: KeyboardAvoidingWrapperProps) {
  return (
    <KeyboardAvoidingView
      style={[styles.flex, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
    >
      <ScrollView
        contentContainerStyle={[styles.content, contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  content: { flexGrow: 1, padding: SPACE.xl },
})
