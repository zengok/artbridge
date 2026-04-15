import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextStyle,
  Alert,
} from 'react-native'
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

interface FormErrors {
  displayName?: string
  username?: string
  email?: string
  password?: string
  passwordConfirm?: string
  terms?: string
}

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

function validate(fields: {
  displayName: string
  username: string
  email: string
  password: string
  passwordConfirm: string
  termsAccepted: boolean
}): FormErrors {
  const errs: FormErrors = {}
  if (fields.displayName.trim().length < 2) errs.displayName = 'Ad en az 2 karakter olmalıdır'
  if (!/^[a-z0-9_]{3,20}$/.test(fields.username))
    errs.username = 'Kullanıcı adı: 3-20 karakter, sadece a-z, 0-9, _'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) errs.email = 'Geçerli bir e-posta giriniz'
  if (fields.password.length < 8) errs.password = 'Şifre en az 8 karakter olmalıdır'
  else if (!/[A-Z]/.test(fields.password)) errs.password = 'En az 1 büyük harf gereklidir'
  else if (!/[a-z]/.test(fields.password)) errs.password = 'En az 1 küçük harf gereklidir'
  else if (!/[0-9]/.test(fields.password)) errs.password = 'En az 1 rakam gereklidir'
  if (fields.password !== fields.passwordConfirm) errs.passwordConfirm = 'Şifreler eşleşmiyor'
  if (!fields.termsAccepted) errs.terms = 'Kullanım şartlarını kabul etmelisiniz'
  return errs
}

function extractMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const e = err as { response?: { data?: { message?: string; error?: string } } }
    return e.response?.data?.message ?? e.response?.data?.error ?? 'Kayıt yapılamadı'
  }
  if (err instanceof Error) return err.message
  return 'Kayıt yapılamadı'
}

export default function Register() {
  const router = useRouter()
  const { register, isLoading } = useAuthStore()
  const { show: showToast } = useToast()

  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})

  const clearError = (field: keyof FormErrors) =>
    setErrors((e) => ({ ...e, [field]: undefined }))

  const handleUsernameChange = (text: string) => {
    // Auto-format: lowercase, remove spaces and invalid chars
    const clean = text.toLowerCase().replace(/[^a-z0-9_]/g, '')
    setUsername(clean)
    clearError('username')
  }

  const strength = password.length > 0 ? getPasswordStrength(password) : null

  const handleRegister = async () => {
    const errs = validate({ displayName, username, email, password, passwordConfirm, termsAccepted })
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})

    try {
      await register({ email: email.trim().toLowerCase(), password, username, displayName: displayName.trim() })
      Alert.alert(
        'Doğrulama E-postası Gönderildi 📬',
        'Hesabınızı etkinleştirmek için gelen kutunuzdaki bağlantıya tıklayın. (Spam klasörünü de kontrol edin)',
        [{ text: 'Tamam', onPress: () => router.replace('/(auth)/login') }]
      )
    } catch (err) {
      const msg = extractMessage(err)
      if (msg.toLowerCase().includes('e-posta')) {
        setErrors({ email: msg })
      } else if (msg.toLowerCase().includes('kullanıcı adı')) {
        setErrors({ username: msg })
      } else {
        showToast(msg, 'error')
      }
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingWrapper>
        <AuthHeader title="Hesap Oluştur 🎨" subtitle="Sanat dünyasına katıl" showBack={false} />

        <AppInput
          label="Ad Soyad"
          placeholder="Adınız Soyadınız"
          value={displayName}
          onChangeText={(t) => { setDisplayName(t); clearError('displayName') }}
          error={errors.displayName}
          autoCapitalize="words"
          returnKeyType="next"
        />

        <AppInput
          label="Kullanıcı Adı"
          placeholder="sanatci_adi"
          value={username}
          onChangeText={handleUsernameChange}
          error={errors.username}
          autoCapitalize="none"
          accessibilityHint="Sadece küçük harf, rakam ve alt çizgi kullanabilirsiniz"
          returnKeyType="next"
        />

        <AppInput
          label="E-posta"
          placeholder="ornek@mail.com"
          value={email}
          onChangeText={(t) => { setEmail(t); clearError('email') }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="next"
        />

        <AppInput
          label="Şifre"
          placeholder="En az 8 karakter"
          value={password}
          onChangeText={(t) => { setPassword(t); clearError('password') }}
          error={errors.password}
          secureTextEntry
          returnKeyType="next"
        />

        {/* Password strength bar */}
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
          label="Şifre Tekrar"
          placeholder="Şifrenizi tekrar girin"
          value={passwordConfirm}
          onChangeText={(t) => { setPasswordConfirm(t); clearError('passwordConfirm') }}
          error={errors.passwordConfirm}
          secureTextEntry
          returnKeyType="done"
          onSubmitEditing={handleRegister}
        />

        {/* Terms checkbox */}
        <TouchableOpacity
          onPress={() => { setTermsAccepted((v) => !v); clearError('terms') }}
          style={styles.termsRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: termsAccepted }}
        >
          <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}>
            {termsAccepted && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.termsText}>
            <TouchableOpacity onPress={() => router.push('/legal/terms')}>
              <Text style={styles.termsLink}>Kullanım şartlarını</Text>
            </TouchableOpacity>
            {' '}ve{' '}
            <TouchableOpacity onPress={() => router.push('/legal/privacy')}>
              <Text style={styles.termsLink}>gizlilik politikasını</Text>
            </TouchableOpacity>
            {' '}okudum, kabul ediyorum
          </Text>
        </TouchableOpacity>
        {errors.terms && <Text style={styles.termsError}>{errors.terms}</Text>}

        <AppButton
          title="Kayıt Ol"
          onPress={handleRegister}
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
          <Text style={styles.footerText}>Zaten hesabın var mı? </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')} accessibilityRole="link">
            <Text style={styles.footerLink}>Giriş Yap</Text>
          </TouchableOpacity>
        </View>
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
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.md },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: colors.white, fontSize: 14, fontWeight: '700' },
  termsText: { flex: 1, fontSize: 13, color: colors.textSecondary, lineHeight: 20 },
  termsLink: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  termsError: { ...(typography.caption as TextStyle), color: colors.error, marginTop: -spacing.sm, marginBottom: spacing.sm },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg, gap: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { ...(typography.body2 as TextStyle), color: colors.textMuted },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  footerText: { ...(typography.body2 as TextStyle), color: colors.textSecondary },
  footerLink: { ...(typography.body2 as TextStyle), color: colors.primary, fontWeight: '600' },
})
