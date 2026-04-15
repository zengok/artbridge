import React, { useState } from 'react'
import { View, Text, StyleSheet, StatusBar, TextStyle } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useToast } from '../../components/ui/ToastManager'
import AppButton from '../../components/ui/AppButton'
import AppInput from '../../components/ui/AppInput'
import AuthHeader from '../../components/ui/AuthHeader'
import KeyboardAvoidingWrapper from '../../components/ui/KeyboardAvoidingWrapper'
import { authService } from '../../services/auth.service'
import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { spacing } from '../../constants/spacing'

export default function ForgotPassword() {
  const router = useRouter()
  const { show: showToast } = useToast()

  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async () => {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed) { setEmailError('E-posta gereklidir'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) { setEmailError('Geçerli bir e-posta giriniz'); return }
    setEmailError('')
    setIsLoading(true)
    try {
      await authService.forgotPassword(trimmed)
      setSent(true)
    } catch {
      showToast('Bir hata oluştu, lütfen tekrar deneyin', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingWrapper>
        <AuthHeader
          title="Şifreni mi Unuttun? 🔑"
          subtitle="E-posta adresinize sıfırlama bağlantısı göndereceğiz"
          showBack
        />

        {sent ? (
          <View style={styles.successBox}>
            <Text style={styles.successIcon}>📬</Text>
            <Text style={styles.successTitle}>E-posta Gönderildi!</Text>
            <Text style={styles.successText}>
              <Text style={styles.successEmail}>{email.trim().toLowerCase()}</Text>
              {' '}adresine şifre sıfırlama bağlantısı gönderdik.{'\n\n'}
              Spam / gereksiz posta klasörünü de kontrol etmeyi unutmayın.
            </Text>
            <AppButton
              title="Giriş Sayfasına Dön"
              onPress={() => router.replace('/(auth)/login')}
              variant="primary"
              fullWidth
            />
          </View>
        ) : (
          <>
            <AppInput
              label="E-posta"
              placeholder="ornek@mail.com"
              value={email}
              onChangeText={(t) => { setEmail(t); setEmailError('') }}
              error={emailError}
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />

            <AppButton
              title="Sıfırlama Linki Gönder"
              onPress={handleSubmit}
              loading={isLoading}
              fullWidth
              variant="primary"
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>Şifreni hatırladın mı? </Text>
              <AppButton
                title="Giriş Yap"
                onPress={() => router.replace('/(auth)/login')}
                variant="ghost"
                size="sm"
              />
            </View>
          </>
        )}
      </KeyboardAvoidingWrapper>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  successBox: { alignItems: 'center', paddingHorizontal: spacing.sm, gap: spacing.md },
  successIcon: { fontSize: 64, marginBottom: spacing.sm },
  successTitle: { ...(typography.h3 as TextStyle), color: colors.success, textAlign: 'center' },
  successText: { ...(typography.body1 as TextStyle), color: colors.textSecondary, textAlign: 'center', lineHeight: 24 },
  successEmail: { color: colors.primary, fontWeight: '600' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.lg },
  footerText: { ...(typography.body2 as TextStyle), color: colors.textSecondary },
})
