/**
 * settings/privacy.tsx — Gizlilik Ayarları
 *
 * Bölümler:
 *  1. Hesap Görünürlüğü   — Herkese Açık / Özel Hesap
 *  2. Takip İzinleri      — Kim takip edebilir / Takip isteklerini onayla
 *  3. Mesajlaşma          — Kim mesaj atabilir
 *  4. Aktivite            — Aktivite göstergesi, okundu bilgisi
 *  5. İçerik              — Etiketlenme, yorum izinleri
 */
import { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  StatusBar, ActivityIndicator, Switch, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

// ── Tipler ───────────────────────────────────────────────────────────────────
type WhoCanOption = 'everyone' | 'followers' | 'nobody'

interface PrivacySettings {
  isPrivateAccount: boolean
  requireFollowApproval: boolean
  whoCanMessage: WhoCanOption
  showActivityStatus: boolean
  showReadReceipts: boolean
  allowTagging: boolean
  allowComments: WhoCanOption
  showInSuggestions: boolean
}

const DEFAULT_PRIVACY: PrivacySettings = {
  isPrivateAccount: false,
  requireFollowApproval: false,
  whoCanMessage: 'everyone',
  showActivityStatus: true,
  showReadReceipts: true,
  allowTagging: true,
  allowComments: 'everyone',
  showInSuggestions: true,
}

// ── Alt Bileşenler ────────────────────────────────────────────────────────────

function SectionTitle({ label, description }: { label: string; description?: string }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{label}</Text>
      {description ? <Text style={styles.sectionDesc}>{description}</Text> : null}
    </View>
  )
}

function Divider() {
  return <View style={styles.divider} />
}

interface ToggleRowProps {
  icon: keyof typeof Ionicons.glyphMap
  iconColor?: string
  label: string
  sublabel?: string
  value: boolean
  onChange: (v: boolean) => void
}

function ToggleRow({ icon, iconColor, label, sublabel, value, onChange }: ToggleRowProps) {
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: (iconColor ?? COLORS.accent) + '18' }]}>
        <Ionicons name={icon} size={18} color={iconColor ?? COLORS.accent} />
      </View>
      <View style={styles.rowContent}>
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

interface SelectRowProps {
  icon: keyof typeof Ionicons.glyphMap
  iconColor?: string
  label: string
  sublabel?: string
  options: { value: WhoCanOption; label: string; icon: string }[]
  value: WhoCanOption
  onChange: (v: WhoCanOption) => void
}

function SelectRow({ icon, iconColor, label, sublabel, options, value, onChange }: SelectRowProps) {
  const selected = options.find((o) => o.value === value)

  const showPicker = () => {
    Alert.alert(label, sublabel ?? 'Bir seçenek seçin', [
      ...options.map((o) => ({
        text: `${o.icon}  ${o.label}${o.value === value ? '  ✓' : ''}`,
        onPress: () => onChange(o.value),
        style: 'default' as const,
      })),
      { text: 'İptal', style: 'cancel' as const },
    ])
  }

  return (
    <TouchableOpacity style={styles.row} onPress={showPicker} activeOpacity={0.7}>
      <View style={[styles.rowIcon, { backgroundColor: (iconColor ?? COLORS.accent) + '18' }]}>
        <Ionicons name={icon} size={18} color={iconColor ?? COLORS.accent} />
      </View>
      <View style={styles.rowContent}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sublabel ? <Text style={styles.rowSublabel}>{sublabel}</Text> : null}
      </View>
      <View style={styles.selectValue}>
        <Text style={styles.selectValueText}>{selected?.icon}  {selected?.label}</Text>
        <Ionicons name="chevron-forward" size={14} color={COLORS.textMuted} />
      </View>
    </TouchableOpacity>
  )
}

// ── Seçenek listeleri ─────────────────────────────────────────────────────────
const WHO_OPTIONS: { value: WhoCanOption; label: string; icon: string }[] = [
  { value: 'everyone',  label: 'Herkes',         icon: '🌍' },
  { value: 'followers', label: 'Takipçilerim',   icon: '👥' },
  { value: 'nobody',    label: 'Kimse',           icon: '🚫' },
]

const COMMENT_OPTIONS: { value: WhoCanOption; label: string; icon: string }[] = [
  { value: 'everyone',  label: 'Herkes',         icon: '🌍' },
  { value: 'followers', label: 'Takipçilerim',   icon: '👥' },
  { value: 'nobody',    label: 'Kapalı',          icon: '🔒' },
]

// ── Ana Ekran ─────────────────────────────────────────────────────────────────
export default function PrivacySettingsScreen() {
  const router = useRouter()
  const [settings, setSettings] = useState<PrivacySettings>(DEFAULT_PRIVACY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Ayarları yükle
  useEffect(() => {
    api.get('/users/me/privacy-settings')
      .then(({ data }) => {
        if (data?.data) setSettings({ ...DEFAULT_PRIVACY, ...data.data })
      })
      .catch(() => {/* defaults */})
      .finally(() => setLoading(false))
  }, [])

  // Herhangi bir ayarı güncelle
  const update = async <K extends keyof PrivacySettings>(key: K, value: PrivacySettings[K]) => {
    const prev = settings
    const updated = { ...settings, [key]: value }
    setSettings(updated)
    setSaving(true)
    try {
      await api.put('/users/me/privacy-settings', updated)
    } catch {
      setSettings(prev) // revert
      Alert.alert('Hata', 'Ayar kaydedilemedi, lütfen tekrar deneyin.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Gizlilik Ayarları</Text>
        </View>
        {saving ? (
          <ActivityIndicator size="small" color={COLORS.accent} style={{ width: 36 }} />
        ) : (
          <View style={{ width: 36 }} />
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 60 }} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >

          {/* ══ Hesap Görünürlüğü ══ */}
          <SectionTitle
            label="🔓  Hesap Görünürlüğü"
            description="Profilinin ve gönderilerinin kimler tarafından görüleceğini belirle"
          />
          <View style={styles.section}>
            <ToggleRow
              icon="lock-closed-outline"
              iconColor={COLORS.warning}
              label="Özel Hesap"
              sublabel="Aktif olduğunda sadece onayladığın takipçiler gönderilerini görebilir"
              value={settings.isPrivateAccount}
              onChange={(v) => update('isPrivateAccount', v)}
            />
            <Divider />
            <ToggleRow
              icon="person-add-outline"
              iconColor={COLORS.warning}
              label="Takip İsteklerini Onayla"
              sublabel="Yeni takipçileri manuel onayla"
              value={settings.requireFollowApproval}
              onChange={(v) => update('requireFollowApproval', v)}
            />
            <Divider />
            <ToggleRow
              icon="search-outline"
              iconColor={COLORS.info}
              label="Önerilerde Görün"
              sublabel="Keşfet ve kullanıcı önerilerinde profilin görünsün"
              value={settings.showInSuggestions}
              onChange={(v) => update('showInSuggestions', v)}
            />
          </View>

          {/* ══ Mesajlaşma ══ */}
          <SectionTitle
            label="💬  Mesajlaşma"
            description="Sana mesaj gönderebilecek kişileri seç"
          />
          <View style={styles.section}>
            <SelectRow
              icon="paper-plane-outline"
              iconColor={COLORS.info}
              label="Mesaj Gönderebilir"
              sublabel="Sana DM atabilecek kişiler"
              options={WHO_OPTIONS}
              value={settings.whoCanMessage}
              onChange={(v) => update('whoCanMessage', v)}
            />
            <Divider />
            <ToggleRow
              icon="checkmark-done-outline"
              iconColor={COLORS.info}
              label="Okundu Bilgisi"
              sublabel="Mesajlarının okunduğunu karşı tarafa göster"
              value={settings.showReadReceipts}
              onChange={(v) => update('showReadReceipts', v)}
            />
          </View>

          {/* ══ Aktivite ══ */}
          <SectionTitle
            label="🟢  Aktivite"
            description="Çevrimiçi durumun ve aktivitelerinin görünürlüğü"
          />
          <View style={styles.section}>
            <ToggleRow
              icon="ellipse-outline"
              iconColor={COLORS.success}
              label="Aktivite Göstergesi"
              sublabel="Takipçilerin çevrimiçi olduğunu görebilsin"
              value={settings.showActivityStatus}
              onChange={(v) => update('showActivityStatus', v)}
            />
          </View>

          {/* ══ İçerik & Etiketler ══ */}
          <SectionTitle
            label="🏷️  İçerik & Etiketler"
            description="Gönderilerindeki etiket ve yorum izinleri"
          />
          <View style={styles.section}>
            <ToggleRow
              icon="pricetag-outline"
              iconColor={COLORS.accent}
              label="Etiketlenmeye İzin Ver"
              sublabel="Başkalarının seni fotoğraf ve videolarında etiketlemesine izin ver"
              value={settings.allowTagging}
              onChange={(v) => update('allowTagging', v)}
            />
            <Divider />
            <SelectRow
              icon="chatbubble-outline"
              iconColor={COLORS.accent}
              label="Yorum Yapabilir"
              sublabel="Gönderilerine yorum yapabilecek kişiler"
              options={COMMENT_OPTIONS}
              value={settings.allowComments}
              onChange={(v) => update('allowComments', v)}
            />
          </View>

          {/* Bilgi notu */}
          <View style={styles.infoNote}>
            <Ionicons name="information-circle-outline" size={16} color={COLORS.textMuted} />
            <Text style={styles.infoNoteText}>
              Gizlilik ayarları anlık olarak uygulanır. Mevcut takipçilerin profil erişimi etkilenmez.
            </Text>
          </View>

          <View style={{ height: SAFE_BOTTOM + SPACE.xl }} />
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

// ── Stiller ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  backBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  scroll: {
    paddingTop: SPACE.sm,
  },

  // Bölüm başlığı
  sectionHead: {
    paddingHorizontal: SPACE.lg,
    marginTop: SPACE.lg,
    marginBottom: SPACE.xs,
  },
  sectionTitle: {
    fontSize: FONT.xs,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  sectionDesc: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: SPACE.xs,
    lineHeight: 16,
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
    minHeight: 56,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  rowContent: {
    flex: 1,
  },
  rowLabel: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.medium,
    color: COLORS.textPrimary,
  },
  rowSublabel: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 17,
  },

  // Select satırı sağ tarafı
  selectValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  selectValueText: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    fontWeight: WEIGHT.medium,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginLeft: SPACE.lg + 34 + SPACE.md,
  },

  // Bilgi notu
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACE.sm,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.lg,
    padding: SPACE.md,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoNoteText: {
    flex: 1,
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
})
