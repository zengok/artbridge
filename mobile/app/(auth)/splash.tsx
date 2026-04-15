import React, { useEffect, useRef } from 'react'
import { View, Text, Animated, StyleSheet, StatusBar } from 'react-native'
import { useRouter } from 'expo-router'
import { colors } from '../../constants/colors'

export default function SplashScreen() {
  const router = useRouter()
  const scaleAnim = useRef(new Animated.Value(0.6)).current
  const opacityAnim = useRef(new Animated.Value(0)).current
  const taglineOpacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(300),
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start()

    const timer = setTimeout(() => {
      router.replace('/(auth)/onboarding')
    }, 2500)

    return () => clearTimeout(timer)
  }, [])

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      <Animated.View
        style={[styles.logoWrapper, { transform: [{ scale: scaleAnim }], opacity: opacityAnim }]}
      >
        {/* Bridge icon using styled View */}
        <View style={styles.logoCircle}>
          <Text style={styles.logoLetters}>AB</Text>
          <View style={styles.bridge}>
            <View style={styles.bridgeArch} />
            <View style={styles.bridgeDeck} />
          </View>
        </View>
      </Animated.View>

      <Animated.View style={{ opacity: taglineOpacity, alignItems: 'center' }}>
        <Text style={styles.appName}>ArtBridge</Text>
        <Text style={styles.tagline}>Sanatı Köprüleyen Platform</Text>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 32,
  },
  logoWrapper: { alignItems: 'center' },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  logoLetters: {
    fontSize: 42,
    fontWeight: '800',
    color: colors.white,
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
    borderColor: colors.accent,
    borderBottomWidth: 0,
  },
  bridgeDeck: {
    width: 52,
    height: 3,
    backgroundColor: colors.accent,
    marginTop: -1,
  },
  appName: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 6,
    letterSpacing: 0.3,
  },
})
