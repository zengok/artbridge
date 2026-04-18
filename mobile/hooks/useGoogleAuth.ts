/**
 * useGoogleAuth — Google OAuth akışını yöneten hook
 *
 * Kullanım:
 *   const { signIn, loading } = useGoogleAuth()
 *   <SocialButton onPress={signIn} loading={loading} />
 *
 * Gerekli .env değişkenleri:
 *   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID  — Google Cloud Console → Web OAuth istemcisi
 *   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID  — (opsiyonel, iOS build için)
 *   EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID — (opsiyonel, Android build için)
 */
import { useEffect, useCallback } from 'react'
import * as Google from 'expo-auth-session/providers/google'
import * as WebBrowser from 'expo-web-browser'
import { useAuthStore } from '../store/authStore'

// Expo Go'da yeniden yönlendirmeyi tamamla
WebBrowser.maybeCompleteAuthSession()

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? ''
const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || 'placeholder-ios'
const ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || 'placeholder-android'

const IS_CONFIGURED = Boolean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID)

export function useGoogleAuth() {
  const { googleSignIn, isGoogleLoading } = useAuthStore()

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: WEB_CLIENT_ID || 'placeholder-web',
    iosClientId: IOS_CLIENT_ID,
    androidClientId: ANDROID_CLIENT_ID,
  })

  useEffect(() => {
    if (response?.type !== 'success') return

    const idToken =
      (response as any).params?.id_token ??
      response.authentication?.idToken

    if (idToken) {
      googleSignIn(idToken).catch(() => {
        // Hata authStore içinde set edildi
      })
    }
  }, [response])

  const signIn = useCallback(() => {
    if (!IS_CONFIGURED) {
      console.warn('[Google Auth] EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID tanımlanmamış')
      return
    }
    promptAsync()
  }, [promptAsync])

  return {
    signIn,
    loading: isGoogleLoading,
    configured: IS_CONFIGURED,
  }
}
