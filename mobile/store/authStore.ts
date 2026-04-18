import { create } from 'zustand'
import * as SecureStore from 'expo-secure-store'
import api from '../services/api'
import { User } from '../types'
import { DEV_CONFIG } from '../constants/devConfig'

const TOKEN_KEY = 'artbridge_access_token'
const REFRESH_KEY = 'artbridge_refresh_token'

export interface RegisterPayload {
  email: string
  password: string
  username: string
  displayName: string
  phone?: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  isGoogleLoading: boolean
  error: string | null

  setTokens: (access: string, refresh: string) => Promise<void>
  setUser: (user: User) => void
  login: (email: string, password: string) => Promise<void>
  register: (data: RegisterPayload) => Promise<void>
  googleSignIn: (idToken: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
  hydrateFromStorage: () => Promise<void>
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
  isGoogleLoading: false,
  error: null,

  setTokens: async (access, refresh) => {
    await SecureStore.setItemAsync(TOKEN_KEY, access)
    await SecureStore.setItemAsync(REFRESH_KEY, refresh)
    set({ accessToken: access, refreshToken: refresh, isAuthenticated: true })
  },

  setUser: (user) => set({ user }),

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.post('/auth/login', { email, password })
      const { user, accessToken, refreshToken } = res.data.data
      await get().setTokens(accessToken, refreshToken)
      set({ user, isLoading: false })
    } catch (err: unknown) {
      set({ isLoading: false, error: extractMessage(err) })
      throw err
    }
  },

  googleSignIn: async (idToken) => {
    set({ isGoogleLoading: true, error: null })
    try {
      const res = await api.post('/auth/google/token', { idToken })
      const { user, accessToken, refreshToken } = res.data.data
      await get().setTokens(accessToken, refreshToken)
      set({ user, isGoogleLoading: false })
    } catch (err: unknown) {
      set({ isGoogleLoading: false, error: extractMessage(err) })
      throw err
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.post('/auth/register', data)
      const { user, accessToken, refreshToken } = res.data.data ?? {}
      if (accessToken && refreshToken && user) {
        // Sunucu otomatik doğruladı (IS_DEV_WITHOUT_EMAIL=true) — direkt giriş yap
        await get().setTokens(accessToken, refreshToken)
        set({ user, isLoading: false })
      } else {
        // E-posta doğrulaması bekleniyor
        set({ isLoading: false })
      }
    } catch (err: unknown) {
      set({ isLoading: false, error: extractMessage(err) })
      throw err
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore server errors
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY)
    await SecureStore.deleteItemAsync(REFRESH_KEY)
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, error: null })
  },

  clearError: () => set({ error: null }),

  hydrateFromStorage: async () => {
    // ─── GELİŞTİRME BYPASS'I ──────────────────────────────────────────────
    if (DEV_CONFIG.BYPASS_AUTH) {
      set({
        user: DEV_CONFIG.MOCK_USER as any,
        isAuthenticated: true,
        isLoading: false,
      })
      return
    }
    // ────────────────────────────────────────────────────────────────────────

    set({ isLoading: true })
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY)
      const refresh = await SecureStore.getItemAsync(REFRESH_KEY)
      if (!token) {
        set({ isAuthenticated: false, isLoading: false })
        return
      }
      const res = await api.get('/users/me')
      // Backend: { success, data: { user } } — bazı sürümlerde data.user, bazılarında data doğrudan user
      const user: User = res.data.data?.user ?? res.data.data
      set({ user, accessToken: token, refreshToken: refresh ?? null, isAuthenticated: true, isLoading: false })
    } catch {
      await SecureStore.deleteItemAsync(TOKEN_KEY)
      await SecureStore.deleteItemAsync(REFRESH_KEY)
      set({ isAuthenticated: false, isLoading: false, user: null, accessToken: null, refreshToken: null })
    }
  },

  checkAuth: async () => get().hydrateFromStorage(),
}))

function extractMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const e = err as { response?: { data?: { message?: string } } }
    return e.response?.data?.message ?? 'Bir hata oluştu'
  }
  return 'Bir hata oluştu'
}
