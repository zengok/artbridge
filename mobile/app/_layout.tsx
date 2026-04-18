import 'react-native-reanimated'
import { useEffect, useState } from 'react'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useFonts } from 'expo-font'
import {
  DMSerifDisplay_400Regular,
  DMSerifDisplay_400Regular_Italic,
} from '@expo-google-fonts/dm-serif-display'
import {
  DMSans_400Regular,
  DMSans_500Medium,
} from '@expo-google-fonts/dm-sans'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import * as Sentry from '@sentry/react-native'

import { useAuthStore } from '../store/authStore'
import { DEV_CONFIG } from '../constants/devConfig'
import { ToastProvider } from '../components/ui/ToastManager'
import {
  configureNotifications,
  registerForPushNotifications,
  addNotificationListeners,
} from '../services/notification.service'

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? '',
  tracesSampleRate: 1.0,
})

export { ErrorBoundary } from 'expo-router'

SplashScreen.preventAutoHideAsync()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 2, retry: 2, refetchOnWindowFocus: false },
  },
})

function RootLayout() {
  const segments = useSegments()
  const router   = useRouter()
  const { isAuthenticated, isLoading, hydrateFromStorage } = useAuthStore()

  const [fontsLoaded, fontError] = useFonts({
    'DMSerifDisplay':        DMSerifDisplay_400Regular,
    'DMSerifDisplay-Italic': DMSerifDisplay_400Regular_Italic,
    'DMSans':                DMSans_400Regular,
    'DMSans-Medium':         DMSans_500Medium,
  })

  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    hydrateFromStorage().finally(() => setAuthReady(true))
    configureNotifications()
  }, [])

  // Hem fontlar hem auth hazır olduğunda splash'ı kaldır
  useEffect(() => {
    if ((fontsLoaded || fontError) && authReady) {
      SplashScreen.hideAsync()
    }
  }, [fontsLoaded, fontError, authReady])

  useEffect(() => {
    // ─── GELİŞTİRME BYPASS'I ────────────────────────────────────────────────
    if (DEV_CONFIG.BYPASS_AUTH) return  // Auth guard tamamen devre dışı
    // ────────────────────────────────────────────────────────────────────────
    if (isLoading) return
    const inAuth = segments[0] === '(auth)'
    if (!isAuthenticated && !inAuth) {
      router.replace('/(auth)/splash')
    } else if (isAuthenticated && inAuth) {
      router.replace('/(tabs)')
    }
  }, [isAuthenticated, isLoading, segments])

  useEffect(() => {
    if (!isAuthenticated) return
    registerForPushNotifications()
    const listeners = addNotificationListeners(router, queryClient)
    return () => listeners?.remove()
  }, [isAuthenticated])

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <QueryClientProvider client={queryClient}>
            <ToastProvider>
              <StatusBar style="dark" backgroundColor="#FAFAFA" />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="index" />
                <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
                <Stack.Screen
                  name="edit-profile"
                  options={{ headerShown: true, title: 'Profili Düzenle', headerBackTitle: 'Geri' }}
                />
                <Stack.Screen
                  name="settings/notifications"
                  options={{ headerShown: true, title: 'Bildirim Ayarları' }}
                />
                <Stack.Screen
                  name="legal/privacy"
                  options={{ headerShown: true, title: 'KVKK ve Gizlilik' }}
                />
                <Stack.Screen
                  name="legal/terms"
                  options={{ headerShown: true, title: 'Kullanım Şartları' }}
                />
              </Stack>
            </ToastProvider>
          </QueryClientProvider>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

export default Sentry.wrap(RootLayout)
