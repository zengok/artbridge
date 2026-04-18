/**
 * veor-intro.tsx — Veor Collection marka tanıtım ekranı
 * Splash'ten sonra, Onboarding'den önce gösterilir.
 * 2.8 saniye sonra onboarding'e geçer.
 */
import { useEffect } from 'react'
import { View, Text, StyleSheet, StatusBar, Dimensions } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
} from 'react-native-reanimated'
import { COLORS, FONT, WEIGHT, SPACE } from '../../constants/theme'

const { width } = Dimensions.get('window')
const LOGO_SIZE = width * 0.58

export default function VeorIntro() {
  const router = useRouter()

  const logoOpacity = useSharedValue(0)
  const logoScale  = useSharedValue(0.75)
  const lineWidth  = useSharedValue(0)
  const textOpacity = useSharedValue(0)
  const textY       = useSharedValue(18)
  const brandOpacity = useSharedValue(0)
  const brandY       = useSharedValue(14)

  useEffect(() => {
    // Logo belirme
    logoOpacity.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) })
    logoScale.value   = withSpring(1, { damping: 14, stiffness: 90 })

    // Ayırıcı çizgi genişleme
    lineWidth.value = withDelay(500, withTiming(width * 0.55, { duration: 600, easing: Easing.out(Easing.cubic) }))

    // "Bu bir Veor Collection ürünüdür" metni
    textOpacity.value = withDelay(800, withTiming(1, { duration: 500 }))
    textY.value       = withDelay(800, withSpring(0, { damping: 16, stiffness: 100 }))

    // Alt marka yazısı
    brandOpacity.value = withDelay(1100, withTiming(1, { duration: 400 }))
    brandY.value       = withDelay(1100, withSpring(0, { damping: 16, stiffness: 100 }))

    const timer = setTimeout(() => {
      router.replace('/(auth)/onboarding')
    }, 2800)

    return () => clearTimeout(timer)
  }, [])

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }))

  const lineStyle = useAnimatedStyle(() => ({
    width: lineWidth.value,
  }))

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }))

  const brandStyle = useAnimatedStyle(() => ({
    opacity: brandOpacity.value,
    transform: [{ translateY: brandY.value }],
  }))

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F0F4F8" />

      {/* Hafif arka plan dekorasyon daireleri */}
      <View style={styles.bgCircleTop} />
      <View style={styles.bgCircleBottom} />

      {/* Logo */}
      <Animated.View style={[styles.logoWrapper, logoStyle]}>
        <Image
          source={require('../../assets/images/veor-logo.jpg')}
          style={styles.logo}
          contentFit="contain"
          transition={200}
        />
      </Animated.View>

      {/* Ayırıcı çizgi */}
      <Animated.View style={[styles.divider, lineStyle]} />

      {/* "Bu bir Veor Collection ürünüdür" */}
      <Animated.Text style={[styles.tagline, textStyle]}>
        Bu bir <Text style={styles.taglineBold}>Veor Collection</Text> ürünüdür
      </Animated.Text>

      {/* "Veor Bilişim" alt brand */}
      <Animated.Text style={[styles.brand, brandStyle]}>
        VEOR BİLİŞİM
      </Animated.Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACE.xl,
  },

  // Dekorasyon daireleri
  bgCircleTop: {
    position: 'absolute',
    width: width * 1.1,
    height: width * 1.1,
    borderRadius: width * 0.55,
    backgroundColor: 'rgba(30, 90, 170, 0.05)',
    top: -width * 0.45,
    left: -width * 0.05,
  },
  bgCircleBottom: {
    position: 'absolute',
    width: width * 0.7,
    height: width * 0.7,
    borderRadius: width * 0.35,
    backgroundColor: 'rgba(100, 180, 220, 0.07)',
    bottom: -width * 0.2,
    right: -width * 0.15,
  },

  logoWrapper: {
    marginBottom: SPACE.xl,
    // Hafif gölge
    shadowColor: '#1E5AAA',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: 24,
  },

  divider: {
    height: 1.5,
    backgroundColor: '#1E5AAA',
    opacity: 0.25,
    marginBottom: SPACE.lg,
    borderRadius: 2,
  },

  tagline: {
    fontSize: FONT.md,
    color: '#3A4A5C',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  taglineBold: {
    fontWeight: WEIGHT.bold,
    color: '#1E5AAA',
  },

  brand: {
    marginTop: SPACE.sm,
    fontSize: FONT.xs,
    color: '#8FA3B8',
    letterSpacing: 2.5,
    fontWeight: WEIGHT.semibold,
  },
})
