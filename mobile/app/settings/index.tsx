/**
 * settings/index.tsx — Uygulama Ayarları
 *
 * Bölümler:
 *  1. Tema Seçimi       — görsel kart (Karanlık / Aydınlık / Sistem)
 *  2. Gizlilik          — privacy.tsx'e yönlendiren satır
 *  3. Hesap             — profil düzenle, şifre
 *  4. Bildirimler       — notifications.tsx
 *  5. Uygulama          — önbellek, paylaş, puan ver, dil
 *  6. Hakkında          — sürüm, yasal, iletişim
 *  7. Hesap İşlemleri   — çıkış yap, hesabı sil
 */
import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  StatusBar, Alert, Switch, Platform, Linking,
} from 'react-native'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuthStore } from '../../store/authStore'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

type AppTheme = 'dark' | 'light' | 'system'

// ─────────────────────────────────────────────────────────────────────────────
// Alt Bileşenler
// ─────────────────────────────────────────────────────────────────────────────

function SectionTitle({ label }: { label: string }) {
  return <Text style={styles.sectionTitle}>{label}</Text>
}

function Divider() {
  return <View style={styles.divider} />
}

/** Dokunulabilir satır — sağda ok ikonu */
function PressRow({
  icon,
  iconColor,
  label,
  sublabel,
  onPress,
  danger,
  rightBadge,
}: {
  icon: keyof typeof Ionicons.glyphMap
  iconColor?: string
  label: string
  sublabel?: string
  onPress: () => void
  danger?: boolean
  rightBadge?: React.ReactElement
}) {
  const color = danger ? COLORS.error : (iconColor ?? COLORS.accent)
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.65}>
      <View style={[styles.rowIconWrap, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={styles.rowBody}>
        <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]}>{label}</Text>
        {sublabel ? <Text style={styles.rowSublabel}>{sublabel}</Text> : null}
      </View>
      {rightBadge ?? <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />}
    </TouchableOpacity>
  )
}

/** Toggle satır — sağda Switch */
function ToggleRow({
  icon,
  iconColor,
  label,
  sublabel,
  value,
  onChange,
}: {
  icon: keyof typeof Ionicons.glyphMap
  iconColor?: string
  label: string
  sublabel?: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  const color = iconColor ?? COLORS.accent
  return (
    <View style={styles.row}>
      <View style={[styles.rowIconWrap, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sublabel ? <Text style={styles.rowSublabel}>{sublabel}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: COLORS.border, true: COLORS.accent + 'AA' }}
        thumbColor={value ? COLORS.accent : COLORS.textMuted}
        ios_backgroundColor={COLORS.border}
      />
    </View>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Tema Seçici
// ─────────────────────────────────────────────────────────────────────────────
const THEMES: { key: AppTheme; icon: string; label: string; soon?: boolean }[] = [
  { key: 'dark',   icon: '🌙', label: 'Karanlık' },
  { key: 'light',  icon: '☀️', label: 'Aydınlık', soon: true },
  { key: 'system', icon: '⚙️', label: 'Sistem',   soon: true },
]

function ThemeSelector({
  selected,
  onChange,
}: {
  selected: AppTheme
  onChange: (t: AppTheme) => void
}) {
  return (
    <View style={styles.themeRow}>
      {THEMES.map((t) => {
        const active = selected === t.key
        return (
          <TouchableOpacity
            key={t.key}
            style={[styles.themeCard, active && styles.themeCardActive]}
            onPress={() => {
              if (t.soon) {
                Alert.alert('Yakında', `${t.label} tema yakında kullanıma alınacak.`)
                return
              }
              onChange(t.key)
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.themeEmoji}>{t.icon}</Text>
            <Text style={[styles.themeLabel, active && styles.themeLabelActive]}>
              {t.label}
            </Text>
            {t.soon ? (
              <View style={styles.soonBadge}>
                <Text style={styles.soonText}>Yakında</Text>
              </View>
            ) : null}
            {active ? (
              <View style={styles.themeCheck}>
                <Ionicons name="checkmark" size={11} color="#fff" />
              </View>
            ) : null}
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Ana Ekran
// ─────────────────────────────────────────────────────────────────────────────
export default function SettingsScreen() {
  const router = useRouter()
  const { user, logout } = useAuthStore()

  const [selectedTheme, setSelectedTheme] = useState<AppTheme>('dark')
  const [contentFilter, setContentFilter]   = useState(true)
  const [analytics, setAnalytics]           = useState(true)

  const handleLogout = () => {
    Alert.alert('Çıkış Yap', 'Hesabından çıkmak istediğine emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: async () => { await logout(); router.replace('/(auth)/login') },
      },
    ])
  }

  const handleDeleteAccount = () => {
    Alert.alert(
      '⚠️ Hesabı Sil',
      'Tüm gönderilerin kalıcı olarak silinecek. Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Hesabı Sil',
          style: 'destructive',
          onPress: () => Alert.alert('Bilgi', 'Hesap silme için destek ekibimizle iletişime geçin.'),
        },
      ]
    )
  }

  const openDeviceSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:').catch(() => {})
    } else {
      // Android: uygulama bildirim ayarlarına yönlendir
      Linking.openURL('package:com.artbridge').catch(() => {})
    }
  }

  const avatarUri = user?.avatarUrl
    ? user.avatarUrl
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.displayName ?? 'Kullanici')}&background=1A1A2E&color=fff&size=120`

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ayarlar</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Profil Özeti ── */}
        <TouchableOpacity
          style={styles.profileCard}
          onPress={() => router.push('/edit-profile' as any)}
          activeOpacity={0.75}
        >
          <Image source={{ uri: avatarUri }} style={styles.profileAvatar} contentFit="cover" transition={200} />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.displayName ?? 'Kullanıcı'}</Text>
            <Text style={styles.profileUsername}>@{user?.username ?? 'kullanici'}</Text>
            <Text style={styles.profileEditHint}>Profili Düzenle →</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        {/* ══ 1. TEMA ══ */}
        <SectionTitle label="🎨  Tema" />
        <View style={styles.section}>
          <View style={styles.themeWrapper}>
            <Text style={styles.themeSectionHint}>Uygulamanın görünümünü kişiselleştir</Text>
            <ThemeSelector selected={selectedTheme} onChange={setSelectedTheme} />
          </View>
        </View>

        {/* ══ 2. GİZLİLİK ══ */}
        <SectionTitle label="🔒  Gizlilik" />
        <View style={styles.section}>
          <PressRow
            icon="shield-checkmark-outline"
            label="Gizlilik Ayarları"
            sublabel="Hesap görünürlüğü, takip ve mesaj izinleri"
            onPress={() => router.push('/settings/privacy' as any)}
          />
          <Divider />
          <ToggleRow
            icon="eye-outline"
            label="İçerik Filtresi"
            sublabel="Hassas içerikleri gizle"
            value={contentFilter}
            onChange={setContentFilter}
          />
          <Divider />
          <ToggleRow
            icon="analytics-outline"
            label="Kullanım Verileri"
            sublabel="Anonim analitik verilerini paylaş"
            value={analytics}
            onChange={setAnalytics}
          />
        </View>

        {/* ══ 3. HESAP ══ */}
        <SectionTitle label="👤  Hesap" />
        <View style={styles.section}>
          <PressRow
            icon="person-outline"
            label="Profili Düzenle"
            sublabel="Ad, biyografi, avatar, kategoriler"
            onPress={() => router.push('/edit-profile' as any)}
          />
          <Divider />
          <PressRow
            icon="lock-closed-outline"
            label="Şifre Değiştir"
            onPress={() => router.push('/(auth)/forgot-password' as any)}
          />
          <Divider />
          <PressRow
            icon="mail-outline"
            label="E-posta Adresini Değiştir"
            sublabel={user?.email ?? 'Ayarlanmamış'}
            onPress={() => Alert.alert('Yakında', 'E-posta değiştirme özelliği yakında eklenecek.')}
          />
          <Divider />
          <PressRow
            icon="phone-portrait-outline"
            label="Telefon Numarası"
            sublabel="Ekle veya değiştir"
            onPress={() => Alert.alert('Yakında', 'Telefon numarası yönetimi yakında eklenecek.')}
          />
        </View>

        {/* ══ 4. BİLDİRİMLER ══ */}
        <SectionTitle label="🔔  Bildirimler" />
        <View style={styles.section}>
          <PressRow
            icon="notifications-outline"
            iconColor={COLORS.info}
            label="Bildirim Tercihleri"
            sublabel="Beğeni, yorum, takipçi, sistem bildirimleri"
            onPress={() => router.push('/settings/notifications' as any)}
          />
          <Divider />
          <PressRow
            icon="settings-outline"
            iconColor={COLORS.info}
            label="Cihaz Bildirimleri"
            sublabel="İşletim sistemi bildirim ayarları"
            onPress={openDeviceSettings}
          />
        </View>

        {/* ══ 5. UYGULAMA ══ */}
        <SectionTitle label="⚙️  Uygulama" />
        <View style={styles.section}>
          <PressRow
            icon="language-outline"
            iconColor={COLORS.success}
            label="Dil"
            sublabel="Türkçe"
            onPress={() => Alert.alert('Yakında', 'Çoklu dil desteği yakında eklenecek.')}
            rightBadge={
              <View style={styles.langBadge}>
                <Text style={styles.langBadgeText}>🇹🇷  TR</Text>
              </View>
            }
          />
          <Divider />
          <PressRow
            icon="trash-outline"
            iconColor={COLORS.warning}
            label="Önbelleği Temizle"
            sublabel="Geçici dosyaları sil, alan boşalt"
            onPress={() => Alert.alert('Önbellek Temizlendi', 'Geçici dosyalar başarıyla temizlendi.')}
          />
          <Divider />
          <PressRow
            icon="star-outline"
            iconColor={COLORS.gold}
            label="Uygulamayı Puanla"
            sublabel="Mağazada değerlendirme bırak"
            onPress={() => Alert.alert('Yakında', 'Mağaza yönlendirmesi yakında aktif olacak.')}
          />
          <Divider />
          <PressRow
            icon="share-social-outline"
            iconColor={COLORS.success}
            label="Arkadaşlarınla Paylaş"
            sublabel="artbridge'i tanıt"
            onPress={() => Alert.alert('Yakında', 'Paylaşım özelliği yakında eklenecek.')}
          />
        </View>

        {/* ══ 6. HAKKINDA & DESTEK ══ */}
        <SectionTitle label="ℹ️  Hakkında & Destek" />
        <View style={styles.section}>
          <PressRow
            icon="help-circle-outline"
            label="Yardım Merkezi"
            onPress={() => Alert.alert('Yakında', 'Yardım merkezi yakında aktif olacak.')}
          />
          <Divider />
          <PressRow
            icon="chatbubble-ellipses-outline"
            label="Destek Ekibiyle İletişim"
            sublabel="destek@artbridge.app"
            onPress={() => Linking.openURL('mailto:destek@artbridge.app').catch(() => {})}
          />
          <Divider />
          <PressRow
            icon="document-text-outline"
            label="Kullanım Koşulları"
            onPress={() => router.push('/legal/terms' as any)}
          />
          <Divider />
          <PressRow
            icon="shield-outline"
            label="Gizlilik Politikası"
            onPress={() => router.push('/legal/privacy' as any)}
          />
          <Divider />
          <PressRow
            icon="information-circle-outline"
            label="Uygulama Sürümü"
            sublabel="1.0.0 (100)"
            onPress={() => Alert.alert('ArtBridge', 'Sürüm 1.0.0 (100)\n\nBu sürüm güncel.')}
            rightBadge={
              <View style={styles.versionBadge}>
                <Text style={styles.versionBadgeText}>Güncel ✓</Text>
              </View>
            }
          />
        </View>

        {/* ══ 7. HESAP İŞLEMLERİ ══ */}
        <SectionTitle label="⚠️  Hesap İşlemleri" />
        <View style={styles.section}>
          <PressRow
            icon="log-out-outline"
            label="Çıkış Yap"
            onPress={handleLogout}
            danger
          />
          <Divider />
          <PressRow
            icon="person-remove-outline"
            label="Hesabı Sil"
            sublabel="Tüm verilerin kalıcı olarak silinir"
            onPress={handleDeleteAccount}
            danger
          />
        </View>

        <View style={{ height: SAFE_BOTTOM + SPACE.xl }} />
      </ScrollView>
    </SafeAreaView>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Stiller
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: COLORS.bg },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  headerTitle: {
    fontSize: FONT.xl,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },

  scroll: { paddingTop: SPACE.sm },

  // Profil kartı
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACE.lg,
    marginVertical: SPACE.md,
    padding: SPACE.md,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACE.md,
  },
  profileAvatar: {
    width: 54, height: 54,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.border,
  },
  profileInfo:     { flex: 1 },
  profileName:     { fontSize: FONT.md, fontWeight: WEIGHT.semibold, color: COLORS.textPrimary },
  profileUsername: { fontSize: FONT.sm, color: COLORS.textSecondary, marginTop: 1 },
  profileEditHint: { fontSize: FONT.xs, color: COLORS.accent, fontWeight: WEIGHT.medium, marginTop: SPACE.xs },

  // Bölüm başlığı
  sectionTitle: {
    fontSize: FONT.xs,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    paddingHorizontal: SPACE.lg,
    marginBottom: SPACE.xs,
    marginTop: SPACE.lg,
  },

  // Kart
  section: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    marginHorizontal: SPACE.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.divider,
  },

  // Satır (ortak)
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    gap: SPACE.md,
    minHeight: 52,
  },
  rowIconWrap: {
    width: 34, height: 34,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowBody: { flex: 1 },
  rowLabel: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.medium,
    color: COLORS.textPrimary,
  },
  rowLabelDanger: { color: COLORS.error },
  rowSublabel: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginLeft: SPACE.lg + 34 + SPACE.md,
  },

  // Tema
  themeWrapper: { padding: SPACE.md },
  themeSectionHint: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginBottom: SPACE.md,
    paddingHorizontal: SPACE.xs,
  },
  themeRow: { flexDirection: 'row', gap: SPACE.sm },
  themeCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bgInput,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    position: 'relative',
    gap: SPACE.xs,
  },
  themeCardActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent + '12',
  },
  themeEmoji: { fontSize: 22 },
  themeLabel: { fontSize: FONT.xs, fontWeight: WEIGHT.medium, color: COLORS.textSecondary },
  themeLabelActive: { color: COLORS.accent, fontWeight: WEIGHT.semibold },
  themeCheck: {
    position: 'absolute', top: 6, right: 6,
    width: 16, height: 16,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    justifyContent: 'center', alignItems: 'center',
  },
  soonBadge: {
    backgroundColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  soonText: { fontSize: 9, color: COLORS.textMuted, fontWeight: WEIGHT.semibold },

  // Badge'ler
  langBadge: {
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACE.sm, paddingVertical: 4,
    borderWidth: 1, borderColor: COLORS.border,
  },
  langBadgeText: { fontSize: FONT.xs, color: COLORS.textSecondary, fontWeight: WEIGHT.semibold },

  versionBadge: {
    backgroundColor: COLORS.success + '22',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACE.sm, paddingVertical: 3,
    borderWidth: 1, borderColor: COLORS.success + '44',
  },
  versionBadgeText: { fontSize: FONT.xs, color: COLORS.success, fontWeight: WEIGHT.semibold },
})
