import { useEffect } from 'react'
import { View, Text, StyleSheet, StatusBar } from 'react-native'
import { useRouter } from 'expo-router'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  Easing,
} from 'react-native-reanimated'
import { COLORS, FONT, WEIGHT, RADIUS } from '../../constants/theme'

export default function SplashScreen() {
  const router = useRouter()

  // Logo animasyonları
  const logoScale = useSharedValue(0.4)
  const logoOpacity = useSharedValue(0)
  const logoRotate = useSharedValue(-15)

  // Tagline animasyonu
  const taglineOpacity = useSharedValue(0)
  const taglineY = useSharedValue(20)

  // Glow halkası
  const glowScale = useSharedValue(0.6)
  const glowOpacity = useSharedValue(0)

  useEffect(() => {
    // Logo belirme + glow
    logoOpacity.value = withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) })
    logoRotate.value = withSpring(0, { damping: 12, stiffness: 100 })
    logoScale.value = withSpring(1, { damping: 10, stiffness: 80 })
    glowScale.value = withDelay(200, withSpring(1.3, { damping: 8 }))
    glowOpacity.value = withDelay(200, withSequence(
      withTiming(0.6, { duration: 500 }),
      withTiming(0.2, { duration: 800 }),
    ))

    // Tagline gecikme ile gözükür
    taglineOpacity.value = withDelay(600, withTiming(1, { duration: 600 }))
    taglineY.value = withDelay(600, withSpring(0, { damping: 14, stiffness: 90 }))

    const timer = setTimeout(() => {
      router.replace('/(auth)/veor-intro' as never)
    }, 2600)

    return () => clearTimeout(timer)
  }, [])

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { scale: logoScale.value },
      { rotate: `${logoRotate.value}deg` },
    ],
  }))

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: glowScale.value }],
  }))

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineY.value }],
  }))

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Glow halkası */}
      <Animated.View style={[styles.glow, glowStyle]} />

      {/* Logo */}
      <Animated.View style={[styles.logoWrapper, logoStyle]}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoLetters}>AB</Text>
          <View style={styles.bridge}>
            <View style={styles.bridgeArch} />
            <View style={styles.bridgeDeck} />
          </View>
        </View>
      </Animated.View>

      {/* App adı + tagline */}
      <Animated.View style={[styles.textBlock, taglineStyle]}>
        <Text style={styles.appName}>ArtBridge</Text>
        <Text style={styles.tagline}>Sanatı Köprüleyen Platform</Text>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 36,
  },
  glow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: COLORS.accent,
    opacity: 0.15,
  },
  logoWrapper: {
    alignItems: 'center',
  },
  logoCircle: {
    width: 128,
    height: 128,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.accent + '55',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 12,
  },
  logoLetters: {
    fontSize: 44,
    fontWeight: WEIGHT.heavy,
    color: COLORS.textPrimary,
    letterSpacing: -2,
  },
  bridge: {
    position: 'absolute',
    bottom: 18,
    width: 60,
    alignItems: 'center',
  },
  bridgeArch: {
    width: 44,
    height: 22,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 3,
    borderColor: COLORS.accent,
    borderBottomWidth: 0,
  },
  bridgeDeck: {
    width: 52,
    height: 3,
    backgroundColor: COLORS.accent,
    marginTop: -1,
  },
  textBlock: {
    alignItems: 'center',
    gap: 8,
  },
  appName: {
    fontSize: FONT.xxxl,
    fontWeight: WEIGHT.heavy,
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: FONT.md,
    color: COLORS.textSecondary,
    letterSpacing: 0.3,
  },
})
