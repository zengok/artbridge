import axios from 'axios'
import * as SecureStore from 'expo-secure-store'
import { API_URL } from '../constants/api'

const TOKEN_KEY = 'artbridge_access_token'
const REFRESH_KEY = 'artbridge_refresh_token'

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// Request: attach access token
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  if (__DEV__) console.log(`[API ➜] ${config.method?.toUpperCase()} ${config.url}`)
  return config
})

// Response: auto-refresh on 401
api.interceptors.response.use(
  (response) => {
    if (__DEV__) console.log(`[API ✓] ${response.status} ${response.config.url}`)
    return response
  },
  async (error) => {
    const original = error.config
    if (__DEV__)
      console.warn(`[API ✗] ${error.response?.status ?? 'Network'} ${original?.url}`, error.response?.data)

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY)
        if (refreshToken) {
          const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken })
          const { accessToken, refreshToken: newRefresh } = res.data.data
          await SecureStore.setItemAsync(TOKEN_KEY, accessToken)
          await SecureStore.setItemAsync(REFRESH_KEY, newRefresh)
          original.headers.Authorization = `Bearer ${accessToken}`
          return api(original)
        }
      } catch {
        // Refresh failed — clear tokens and let the app redirect to login
        await SecureStore.deleteItemAsync(TOKEN_KEY)
        await SecureStore.deleteItemAsync(REFRESH_KEY)
        // Import dynamically to avoid circular dep
        const { useAuthStore } = await import('../store/authStore')
        useAuthStore.getState().logout()
      }
    }

    return Promise.reject(error)
  }
)

export default api
