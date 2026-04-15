import { Platform, Dimensions } from 'react-native'

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window')

export const SCREEN = { width: SCREEN_W, height: SCREEN_H }

export const COLORS = {
  // Brand
  primary: '#1A1A2E',        // Derin lacivert — ana renk
  primaryMid: '#16213E',
  accent: '#E94560',         // Canlı kırmızı-pembe — CTA, like, aktif
  accentSoft: '#FF6B8A',
  gold: '#F5A623',           // Aylık sıralama, rozet

  // Backgrounds
  bg: '#0F0F1A',             // Ana arka plan (koyu)
  bgCard: '#1A1A2E',         // Kart arka planı
  bgInput: '#16213E',        // Input arka planı
  bgOverlay: 'rgba(0,0,0,0.6)',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#A8B2D8',
  textMuted: '#4A5568',
  textOnAccent: '#FFFFFF',

  // Borders & Dividers
  border: '#2D3561',
  borderLight: '#1E2A4A',
  divider: 'rgba(255,255,255,0.06)',

  // Status
  success: '#00D4AA',
  error: '#FF4757',
  warning: '#FFA502',
  info: '#5352ED',

  // Tab & Navigation
  tabActive: '#E94560',
  tabInactive: '#4A5568',
  tabBg: '#0F0F1A',

  // Category colors
  MUZIK: '#9B59B6',
  TIYATRO: '#E74C3C',
  RESIM: '#3498DB',
  DANS: '#E67E22',
  EDEBIYAT: '#27AE60',
  FOTOGRAF: '#1ABC9C',
  DIGER: '#95A5A6',
} as const

export const FONT = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 30,
} as const

export const WEIGHT = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  heavy: '800' as const,
} as const

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 999,
} as const

export const SPACE = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48,
} as const

export const SHADOW = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  glow: {
    shadowColor: '#E94560',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
} as const

// Platform safe bottom padding
export const SAFE_BOTTOM = Platform.OS === 'ios' ? 34 : 16
