import React, { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, TextStyle } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuthStore } from '../../store/authStore'
import { useToast } from '../../components/ui/ToastManager'
import AppButton from '../../components/ui/AppButton'
import AppInput from '../../components/ui/AppInput'
import SocialButton from '../../components/ui/SocialButton'
import AuthHeader from '../../components/ui/AuthHeader'
import KeyboardAvoidingWrapper from '../../components/ui/KeyboardAvoidingWrapper'
import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { spacing } from '../../constants/spacing'

interface FormErrors { email?: string; password?: string }

function validate(email: string, password: string): FormErrors {
  const errs: FormErrors = {}
  if (!email.trim()) errs.email = 'E-posta gereklidir'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Geçerli bir e-posta giriniz'
  if (!password) errs.password = 'Şifre gereklidir'
  return errs
}

function extractMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const e = err as { response?: { data?: { message?: string } } }
    return e.response?.data?.message ?? e.response?.data?.error ?? 'Giriş yapılamadı'
  }
  return 'Giriş yapılamadı'
}

export default function Login() {
  const router = useRouter()
  const { login, isLoading } = useAuthStore()
  const { show: showToast } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})

  const handleLogin = async () => {
    const errs = validate(email.trim(), password)
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    try {
      await login(email.trim().toLowerCase(), password)
      router.replace('/(tabs)')
    } catch (err) {
      showToast(extractMessage(err), 'error')
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingWrapper>
        <AuthHeader title="Tekrar Hoşgeldin 👋" subtitle="Hesabına giriş yap" showBack={false} />

        <AppInput
          label="E-posta"
          placeholder="ornek@mail.com"
          value={email}
          onChangeText={(t) => { setEmail(t); setErrors((e) => ({ ...e, email: undefined })) }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          accessibilityHint="E-posta adresinizi girin"
          returnKeyType="next"
        />

        <AppInput
          label="Şifre"
          placeholder="••••••••"
          value={password}
          onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: undefined })) }}
          error={errors.password}
          secureTextEntry
          accessibilityHint="Şifrenizi girin"
          returnKeyType="done"
          onSubmitEditing={handleLogin}
        />

        <TouchableOpacity
          onPress={() => router.push('/(auth)/forgot-password')}
          style={styles.forgotLink}
          accessibilityRole="link"
          accessibilityLabel="Şifremi unuttum"
        >
          <Text style={styles.forgotText}>Şifremi Unuttum</Text>
        </TouchableOpacity>

        <AppButton
          title="Giriş Yap"
          onPress={handleLogin}
          loading={isLoading}
          fullWidth
          variant="primary"
        />

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>veya</Text>
          <View style={styles.dividerLine} />
        </View>

        <SocialButton onPress={() => showToast('Google girişi yakında aktif olacak', 'info')} />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Hesabın yok mu? </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/register')} accessibilityRole="link">
            <Text style={styles.footerLink}>Kayıt Ol</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingWrapper>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  forgotLink: { alignSelf: 'flex-end', marginBottom: spacing.lg },
  forgotText: { color: colors.primary, fontSize: 14, fontWeight: '500' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg, gap: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { ...(typography.body2 as TextStyle), color: colors.textMuted },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerText: { ...(typography.body2 as TextStyle), color: colors.textSecondary },
  footerLink: { ...(typography.body2 as TextStyle), color: colors.primary, fontWeight: '600' },
})
