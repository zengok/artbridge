import React, { useEffect, useRef, useState } from 'react'
import { View, Text, StyleSheet, StatusBar, TextStyle, Animated } from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useToast } from '../../components/ui/ToastManager'
import AppButton from '../../components/ui/AppButton'
import { authService } from '../../services/auth.service'
import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { spacing } from '../../constants/spacing'

type Status = 'loading' | 'success' | 'error'

export default function VerifyEmail() {
  const router = useRouter()
  const { token } = useLocalSearchParams<{ token: string }>()
  const { show: showToast } = useToast()

  const [status, setStatus] = useState<Status>('loading')
  const [isResending, setIsResending] = useState(false)

  const scaleAnim = useRef(new Animated.Value(0)).current
  const opacityAnim = useRef(new Animated.Value(0)).current

  const animateIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 7, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start()
  }

  useEffect(() => {
    if (!token) {
      setStatus('error')
      animateIn()
      return
    }

    authService
      .verifyEmail(token)
      .then(() => {
        setStatus('success')
        animateIn()
      })
      .catch(() => {
        setStatus('error')
        animateIn()
      })
  }, [token])

  const handleResend = async () => {
    // Navigate to login; user can request resend from there or a dedicated flow
    // For now: ask user to re-register or contact support — token not available here
    showToast('Lütfen kayıt e-postanızı kontrol edin veya tekrar kayıt olun', 'info')
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.container}>
        {status === 'loading' && (
          <View style={styles.loadingBox}>
            <Text style={styles.loadingIcon}>⏳</Text>
            <Text style={styles.loadingTitle}>Doğrulanıyor...</Text>
            <Text style={styles.loadingText}>E-posta adresiniz doğrulanıyor, lütfen bekleyin.</Text>
          </View>
        )}

        {status === 'success' && (
          <Animated.View
            style={[styles.resultBox, { transform: [{ scale: scaleAnim }], opacity: opacityAnim }]}
          >
            <Text style={styles.resultIcon}>✅</Text>
            <Text style={[styles.resultTitle, { color: colors.success }]}>E-posta Doğrulandı!</Text>
            <Text style={styles.resultText}>
              Hesabınız başarıyla etkinleştirildi. Artık giriş yapabilirsiniz.
            </Text>
            <AppButton
              title="Giriş Yap"
              onPress={() => router.replace('/(auth)/login')}
              variant="primary"
              fullWidth
            />
          </Animated.View>
        )}

        {status === 'error' && (
          <Animated.View
            style={[styles.resultBox, { transform: [{ scale: scaleAnim }], opacity: opacityAnim }]}
          >
            <Text style={styles.resultIcon}>❌</Text>
            <Text style={[styles.resultTitle, { color: colors.error }]}>Doğrulama Başarısız</Text>
            <Text style={styles.resultText}>
              Bu bağlantı geçersiz veya süresi dolmuş.{'\n'}
              Yeni bir doğrulama e-postası talep edebilirsiniz.
            </Text>
            <AppButton
              title="Yeni Link Gönder"
              onPress={handleResend}
              loading={isResending}
              variant="primary"
              fullWidth
            />
            <AppButton
              title="Giriş Sayfasına Dön"
              onPress={() => router.replace('/(auth)/login')}
              variant="outline"
              fullWidth
            />
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  loadingBox: { alignItems: 'center', gap: spacing.md },
  loadingIcon: { fontSize: 64 },
  loadingTitle: { ...(typography.h3 as TextStyle), color: colors.textPrimary, textAlign: 'center' },
  loadingText: { ...(typography.body1 as TextStyle), color: colors.textSecondary, textAlign: 'center', lineHeight: 24 },
  resultBox: { alignItems: 'center', gap: spacing.md, width: '100%' },
  resultIcon: { fontSize: 72 },
  resultTitle: { ...(typography.h2 as TextStyle), textAlign: 'center' },
  resultText: {
    ...(typography.body1 as TextStyle),
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.sm,
  },
})
