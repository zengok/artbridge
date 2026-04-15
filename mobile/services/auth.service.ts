import api from './api'
import { User } from '../types'

export interface RegisterPayload {
  email: string
  password: string
  username: string
  displayName: string
  phone?: string
}

export interface AuthResponse {
  success: true
  data: {
    user: User
    accessToken: string
    refreshToken: string
  }
}

export interface TokenResponse {
  success: true
  data: {
    accessToken: string
    refreshToken: string
  }
}

export const authService = {
  register: async (data: RegisterPayload): Promise<AuthResponse['data']> => {
    const res = await api.post<AuthResponse>('/auth/register', data)
    return res.data.data
  },

  login: async (email: string, password: string): Promise<AuthResponse['data']> => {
    const res = await api.post<AuthResponse>('/auth/login', { email, password })
    return res.data.data
  },

  refreshToken: async (token: string): Promise<TokenResponse['data']> => {
    const res = await api.post<TokenResponse>('/auth/refresh', { refreshToken: token })
    return res.data.data
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout')
  },

  verifyEmail: async (token: string): Promise<void> => {
    await api.get(`/auth/verify-email?token=${token}`)
  },

  forgotPassword: async (email: string): Promise<void> => {
    await api.post('/auth/forgot-password', { email })
  },

  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    await api.post('/auth/reset-password', { token, newPassword })
  },

  resendVerification: async (email: string): Promise<void> => {
    await api.post('/auth/resend-verification', { email })
  },

  getMe: async (): Promise<User> => {
    const res = await api.get<{ success: true; data: User }>('/users/me')
    return res.data.data
  },
}
