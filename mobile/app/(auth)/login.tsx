import React, { useState, useEffect } from 'react'
import {
  View, TextInput, TouchableOpacity, StyleSheet, ScrollView, StatusBar,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuthStore } from '../../store/authStore'
import { useToast } from '../../components/ui/ToastManager'
import { useGoogleAuth } from '../../hooks/useGoogleAuth'
import { colors, spacing, radius, typography } from '../../src/theme/tokens'
import {
  DisplayTitle, SectionTitle, Caption, Label,
} from '../../components/ui/Typography'
import Button from '../../components/ui/Button'

// ─── Validation ───────────────────────────────────────────────────────────────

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
    const e = err as { response?: { data?: { message?: string, error?: string } } }
    return e.response?.data?.message ?? e.response?.data?.error ?? 'Giriş yapılamadı'
  }
  return 'Giriş yapılamadı'
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function Login() {
  const router = useRouter()
  const { login, isLoading, isAuthenticated } = useAuthStore()
  const { show: showToast } = useToast()
  const { signIn: googleSignIn, loading: googleLoading, configured: googleConfigured } = useGoogleAuth()

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors]     = useState<FormErrors>({})

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.replace('/(tabs)')
    }
  }, [isAuthenticated, isLoading])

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

  const handleGoogleSignIn = () => {
    try { googleSignIn() } catch { showToast('Google ile giriş başarısız', 'error') }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.cream} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={styles.logoArea}>
          <DisplayTitle style={styles.logoTitle}>ArtBridge</DisplayTitle>
          <Caption style={styles.logoCaption}>Sanatı birbirine bağla</Caption>
        </View>

        {/* Welcome */}
        <SectionTitle style={styles.welcome}>Hoş geldin</SectionTitle>

        {/* E-posta */}
        <Label style={styles.fieldLabel}>E-posta</Label>
        <TextInput
          style={[styles.input, errors.email ? styles.inputError : null]}
          placeholder="ornek@mail.com"
          placeholderTextColor={colors.muted}
          value={email}
          onChangeText={(t) => { setEmail(t); setErrors((e) => ({ ...e, email: undefined })) }}
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="next"
        />
        {errors.email ? <Caption style={styles.errorText}>{errors.email}</Caption> : null}

        {/* Şifre */}
        <Label style={styles.fieldLabel}>Şifre</Label>
        <TextInput
          style={[styles.input, errors.password ? styles.inputError : null]}
          placeholder="••••••••"
          placeholderTextColor={colors.muted}
          value={password}
          onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: undefined })) }}
          secureTextEntry
          returnKeyType="done"
          onSubmitEditing={handleLogin}
        />
        {errors.password ? <Caption style={styles.errorText}>{errors.password}</Caption> : null}

        <TouchableOpacity
          style={styles.forgotLink}
          onPress={() => router.push('/(auth)/forgot-password')}
        >
          <Caption style={styles.forgotText}>Şifremi Unuttum</Caption>
        </TouchableOpacity>

        {/* Giriş butonu */}
        <Button
          label="Giriş Yap"
          variant="primary"
          onPress={handleLogin}
          loading={isLoading}
          fullWidth
        />

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Caption style={styles.dividerText}>veya</Caption>
          <View style={styles.dividerLine} />
        </View>

        {/* Sosyal butonlar */}
        {googleConfigured && (
          <>
            <Button
              label="Google ile devam et"
              variant="outline"
              onPress={handleGoogleSignIn}
              loading={googleLoading}
              fullWidth
            />
            <View style={styles.gap} />
          </>
        )}
        <Button
          label="Telefon ile giriş"
          variant="outline"
          onPress={() => router.push('/(auth)/register')}
          fullWidth
        />

        {/* Footer */}
        <View style={styles.footer}>
          <Caption>Hesabın yok mu? </Caption>
          <TouchableOpacity onPress={() => router.replace('/(auth)/register')}>
            <Caption style={styles.footerLink}>Kayıt Ol</Caption>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  logoArea: {
    alignItems: 'center',
    marginBottom: spacing.xxl + spacing.md,
  },
  logoTitle: {
    fontSize: 36,
  },
  logoCaption: {
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
  welcome: {
    marginBottom: spacing.xl,
  },
  fieldLabel: {
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.ink,
  },
  inputError: {
    borderColor: colors.accent,
  },
  errorText: {
    color: colors.accent,
    marginTop: 4,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  forgotText: {
    color: colors.accent,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xl,
    gap: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    paddingHorizontal: 4,
  },
  gap: {
    height: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  footerLink: {
    color: colors.accent,
    fontFamily: typography.sansMedium,
  },
})
