import React, { createContext, useContext, useCallback, useRef, useState } from 'react'
import {
  Animated,
  Text,
  StyleSheet,
  View,
  Platform,
  TextStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { spacing } from '../../constants/spacing'

type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastConfig {
  message: string
  type: ToastType
}

interface ToastContextValue {
  show: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue>({ show: () => {} })

export const useToast = () => useContext(ToastContext)

const typeConfig: Record<ToastType, { bg: string; icon: string }> = {
  success: { bg: colors.success, icon: 'checkmark-circle' },
  error:   { bg: colors.error,   icon: 'close-circle' },
  info:    { bg: colors.primary, icon: 'information-circle' },
  warning: { bg: colors.warning, icon: 'warning' },
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets()
  const [toast, setToast] = useState<ToastConfig | null>(null)
  const slideAnim = useRef(new Animated.Value(-100)).current
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = useCallback((message: string, type: ToastType = 'info') => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)

    setToast({ message, type })
    Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }).start()

    timeoutRef.current = setTimeout(() => {
      Animated.timing(slideAnim, { toValue: -120, duration: 300, useNativeDriver: true }).start(() =>
        setToast(null)
      )
    }, 3000)
  }, [slideAnim])

  const cfg = toast ? typeConfig[toast.type] : null

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast && cfg && (
        <Animated.View
          style={[
            styles.container,
            { top: insets.top + spacing.sm, backgroundColor: cfg.bg },
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          <Ionicons name={cfg.icon as 'checkmark-circle'} size={20} color={colors.white} />
          <Text style={styles.message}>{toast.message}</Text>
        </Animated.View>
      )}
    </ToastContext.Provider>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
    zIndex: 9999,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    gap: spacing.sm,
  },
  message: {
    ...(typography.body2 as TextStyle),
    color: colors.white,
    fontWeight: '500',
    flex: 1,
  },
})
