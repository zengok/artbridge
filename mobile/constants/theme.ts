export const COLORS = {
  // Brand
  primary: '#1A5276',
  primaryLight: '#2E86C1',
  primaryDark: '#0D2C40',
  accent: '#E67E22',
  accentLight: '#F39C12',
  
  // Backgrounds
  background: '#FFFFFF',
  surface: '#F8F9FA',
  card: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.5)',
  
  // Text
  textPrimary: '#2C3E50',
  textSecondary: '#7F8C8D',
  textTertiary: '#95A5A6',
  textOnPrimary: '#FFFFFF',
  
  // Borders
  border: '#E5E7EB',
  borderLight: '#F0F0F0',
  
  // Status
  success: '#27AE60',
  successLight: '#D5F5E3',
  error: '#E74C3C',
  errorLight: '#FADBD8',
  warning: '#F39C12',
  warningLight: '#FCF3CF',
  info: '#3498DB',
  infoLight: '#D6EAF8',
  
  // Like
  likeRed: '#E74C3C',
  
  // Categories
  muzik: '#8E44AD',
  tiyatro: '#E74C3C',
  resim: '#3498DB',
  dans: '#E67E22',
  edebiyat: '#27AE60',
  fotograf: '#1ABC9C',
  diger: '#95A5A6',
};

export const TYPOGRAPHY = {
  h1: { fontSize: 28, fontWeight: '700' as const, color: COLORS.textPrimary },
  h2: { fontSize: 22, fontWeight: '700' as const, color: COLORS.textPrimary },
  h3: { fontSize: 18, fontWeight: '600' as const, color: COLORS.textPrimary },
  body: { fontSize: 15, fontWeight: '400' as const, color: COLORS.textPrimary },
  bodyBold: { fontSize: 15, fontWeight: '600' as const, color: COLORS.textPrimary },
  caption: { fontSize: 13, fontWeight: '400' as const, color: COLORS.textSecondary },
  small: { fontSize: 11, fontWeight: '400' as const, color: COLORS.textTertiary },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const SHADOW = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
};
