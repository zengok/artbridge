import React, { useState } from 'react'
import { View, Text, StyleSheet, StatusBar, TextStyle } from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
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

interface FormErrors { password?: string; passwordConfirm?: string }

function getPasswordStrength(pw: string): { level: 'weak' | 'medium' | 'strong'; color: string; label: string } {
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[a-z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^a-zA-Z0-9]/.test(pw)) score++
  if (score <= 2) return { level: 'weak', color: colors.error, label: 'Zayıf' }
  if (score <= 3) return { level: 'medium', color: colors.warning, label: 'Orta' }
  return { level: 'strong', color: colors.success, label: 'Güçlü' }
}

export default function ResetPassword() {
  const router = useRouter()
  const { token } = useLocalSearchParams<{ token: string }>()
  const { show: showToast } = useToast()

  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [isLoading, setIsLoading] = useState(false)

  const strength = password.length > 0 ? getPasswordStrength(password) : null

  const handleReset = async () => {
    const errs: FormErrors = {}
    if (password.length < 8) errs.password = 'Şifre en az 8 karakter olmalıdır'
    else if (!/[A-Z]/.test(password)) errs.password = 'En az 1 büyük harf gereklidir'
    else if (!/[a-z]/.test(password)) errs.password = 'En az 1 küçük harf gereklidir'
    else if (!/[0-9]/.test(password)) errs.password = 'En az 1 rakam gereklidir'
    if (password !== passwordConfirm) errs.passwordConfirm = 'Şifreler eşleşmiyor'
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})

    if (!token) {
      showToast('Geçersiz sıfırlama bağlantısı', 'error')
      return
    }

    setIsLoading(true)
    try {
      await authService.resetPassword(token, password)
      showToast('Şifreniz başarıyla güncellendi!', 'success')
      router.replace('/(auth)/login')
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined
      showToast(msg ?? 'Geçersiz veya süresi dolmuş bağlantı', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  if (!token) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Geçersiz Bağlantı</Text>
          <Text style={styles.errorText}>Bu şifre sıfırlama bağlantısı geçersiz.</Text>
          <AppButton
            title="Yeni Link İste"
            onPress={() => router.replace('/(auth)/forgot-password')}
            variant="primary"
            fullWidth
          />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingWrapper>
        <AuthHeader
          title="Yeni Şifre Belirle 🔐"
          subtitle="Güvenli bir şifre seçin"
          showBack={false}
        />

        <AppInput
          label="Yeni Şifre"
          placeholder="En az 8 karakter"
          value={password}
          onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: undefined })) }}
          error={errors.password}
          secureTextEntry
          returnKeyType="next"
        />

        {strength && (
          <View style={styles.strengthWrapper}>
            <View style={styles.strengthBarBg}>
              <View
                style={[
                  styles.strengthBar,
                  {
                    width: strength.level === 'weak' ? '33%' : strength.level === 'medium' ? '66%' : '100%',
                    backgroundColor: strength.color,
                  },
                ]}
              />
            </View>
            <Text style={[styles.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
          </View>
        )}

        <AppInput
          label="Yeni Şifre Tekrar"
          placeholder="Şifrenizi tekrar girin"
          value={passwordConfirm}
          onChangeText={(t) => { setPasswordConfirm(t); setErrors((e) => ({ ...e, passwordConfirm: undefined })) }}
          error={errors.passwordConfirm}
          secureTextEntry
          returnKeyType="done"
          onSubmitEditing={handleReset}
        />

        <AppButton
          title="Şifremi Güncelle"
          onPress={handleReset}
          loading={isLoading}
          fullWidth
          variant="primary"
        />
      </KeyboardAvoidingWrapper>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  strengthWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: -spacing.sm,
    marginBottom: spacing.md,
  },
  strengthBarBg: { flex: 1, height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  strengthBar: { height: '100%', borderRadius: 2 },
  strengthLabel: { fontSize: 12, fontWeight: '500', width: 44 },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  errorIcon: { fontSize: 64 },
  errorTitle: { ...(typography.h3 as TextStyle), color: colors.textPrimary, textAlign: 'center' },
  errorText: { ...(typography.body1 as TextStyle), color: colors.textSecondary, textAlign: 'center' },
})
