import React, { useEffect, useRef } from 'react'
import { View, Text, StyleSheet, Animated, Modal } from 'react-native'
import { colors } from '../../constants/colors'
import { spacing } from '../../constants/spacing'

interface UploadProgressProps {
  progress: number      // 0–100
  isVisible: boolean
  label?: string
}

export default function UploadProgress({
  progress,
  isVisible,
  label = 'Yükleniyor...',
}: UploadProgressProps) {
  const widthAnim = useRef(new Animated.Value(0)).current
  const successOpacity = useRef(new Animated.Value(0)).current
  const prevProgress = useRef(0)

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: progress,
      duration: 200,
      useNativeDriver: false,
    }).start()

    if (progress === 100 && prevProgress.current < 100) {
      Animated.sequence([
        Animated.delay(200),
        Animated.timing(successOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start()
    }

    prevProgress.current = progress
  }, [progress])

  const barWidth = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  })

  const barColor = progress === 100 ? colors.success : colors.accent

  return (
    <Modal
      transparent
      visible={isVisible}
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Label */}
          <Text style={styles.label} numberOfLines={1}>
            {progress === 100 ? 'Yükleme tamamlandı!' : label}
          </Text>

          {/* Progress bar */}
          <View style={styles.barBg}>
            <Animated.View
              style={[styles.barFill, { width: barWidth, backgroundColor: barColor }]}
            />
          </View>

          {/* Percentage */}
          <View style={styles.row}>
            <Animated.Text style={[styles.tick, { opacity: successOpacity }]}>
              ✓
            </Animated.Text>
            <Text style={[styles.percentage, { color: barColor }]}>
              %{Math.round(progress)}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: spacing.lg,
    width: '100%',
    gap: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  barBg: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  tick: {
    fontSize: 18,
    color: colors.success,
    fontWeight: '700',
  },
  percentage: {
    fontSize: 14,
    fontWeight: '600',
  },
})
