import { Redirect } from 'expo-router'
import { View, ActivityIndicator } from 'react-native'
import { useAuthStore } from '../store/authStore'
import { colors } from '../constants/colors'
import { DEV_CONFIG } from '../constants/devConfig'

export default function Index() {
  const { isAuthenticated, isLoading } = useAuthStore()

  // ─── GELİŞTİRME BYPASS'I ──────────────────────────────────────────────────
  // DEV_CONFIG.BYPASS_AUTH = false yapıldığında bu satır otomatik devre dışı kalır
  if (DEV_CONFIG.BYPASS_AUTH) {
    return <Redirect href="/(tabs)" />
  }
  // ──────────────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return isAuthenticated ? (
    <Redirect href="/(tabs)" />
  ) : (
    <Redirect href="/(auth)/splash" />
  )
}
