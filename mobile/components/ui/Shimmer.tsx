/**
 * Shimmer.tsx — 60fps shimmer skeleton animasyonu
 * react-native-reanimated v3 ile UI thread'de çalışır, JS thread bloklanmaz.
 * Kullanım: <Shimmer width={200} height={16} borderRadius={8} />
 */
import { useEffect } from 'react'
import { StyleSheet, ViewStyle } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated'
import { COLORS } from '../../constants/theme'

interface ShimmerProps {
  width?: number | `${number}%`
  height: number
  borderRadius?: number
  style?: ViewStyle
}

export default function Shimmer({ width = '100%', height, borderRadius = 6, style }: ShimmerProps) {
  const opacity = useSharedValue(0.4)

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.4, { duration: 800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,   // sonsuz tekrar
      false // yön ters çevrilmez (zaten sequence ile yapıldı)
    )
    return () => cancelAnimation(opacity)
  }, [])

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: COLORS.border,
        },
        animatedStyle,
        style,
      ]}
    />
  )
}

/** Yardımcı — birden fazla shimmer satırı */
export function ShimmerLine({ lines = 2, gap = 8 }: { lines?: number; gap?: number }) {
  const widths = ['90%', '70%', '80%', '60%', '75%']
  return (
    <>
      {Array.from({ length: lines }).map((_, i) => (
        <Shimmer
          key={i}
          width={widths[i % widths.length] as any}
          height={12}
          borderRadius={4}
          style={i > 0 ? { marginTop: gap } : undefined}
        />
      ))}
    </>
  )
}
