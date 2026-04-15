/**
 * Geliştirme yapılandırması
 * Uygulama tamamlandığında tüm flagleri false yapın.
 */
export const DEV_CONFIG = {
  /**
   * true  → Kayıt/giriş ekranları atlanır, uygulama direkt (tabs)'a açılır.
   * false → Normal auth akışı çalışır (production davranışı).
   */
  BYPASS_AUTH: false,

  /**
   * BYPASS_AUTH aktifken kullanılacak sahte kullanıcı verisi.
   * Backend bağlantısı olmadan UI geliştirmek için kullanılır.
   */
  MOCK_USER: {
    id: 'dev-user-001',
    email: 'dev@artbridge.app',
    username: 'devuser',
    displayName: 'Geliştirici',
    avatarUrl: null,
    bio: null,
    role: 'USER',
    isVerified: true,
    authProvider: 'EMAIL',
    artCategories: [],
    createdAt: new Date().toISOString(),
  },
} as const
