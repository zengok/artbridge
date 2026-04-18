import { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, Switch, ScrollView, ActivityIndicator,
  StatusBar,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS, SAFE_BOTTOM } from '../../constants/theme'

interface NotificationPreferences {
  likes: boolean
  comments: boolean
  follows: boolean
  shares: boolean
  rankings: boolean
  system: boolean
}

const ITEMS: { key: keyof NotificationPreferences; icon: keyof typeof Ionicons.glyphMap; title: string; description: string }[] = [
  { key: 'likes',    icon: 'heart-outline',          title: 'Beğeniler',          description: 'Gönderileriniz beğenildiğinde' },
  { key: 'comments', icon: 'chatbubble-outline',      title: 'Yorumlar',           description: 'Gönderilerinize yorum yapıldığında' },
  { key: 'follows',  icon: 'person-add-outline',      title: 'Yeni Takipçiler',    description: 'Sizi takip etmeye başlayanlar' },
  { key: 'shares',   icon: 'share-social-outline',    title: 'Paylaşımlar',        description: 'Gönderileriniz paylaşıldığında' },
  { key: 'rankings', icon: 'trophy-outline',          title: 'Sıralamalar',        description: 'Aylık sıralamalara girdiğinizde' },
  { key: 'system',   icon: 'notifications-outline',   title: 'Sistem Bildirimleri', description: 'Önemli güncellemeler ve duyurular' },
]

export default function NotificationSettingsScreen() {
  const router = useRouter()
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    likes: true, comments: true, follows: true,
    shares: true, rankings: true, system: true,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)

  useEffect(() => {
    api.get('/users/me/notification-preferences')
      .then(({ data }) => {
        if (data?.data) setPreferences(data.data as NotificationPreferences)
      })
      .catch(() => {/* defaults */})
      .finally(() => setLoading(false))
  }, [])

  const toggle = async (key: keyof NotificationPreferences) => {
    const updated = { ...preferences, [key]: !preferences[key] }
    setPreferences(updated)
    setSaving(key)
    try {
      await api.put('/users/me/notification-preferences', updated)
    } catch {
      setPreferences(preferences) // revert
    } finally {
      setSaving(null)
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Bildirim Ayarları</Text>
        <View style={{ width: 36 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 60 }} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionTitle}>Bildirim Türleri</Text>
          <View style={styles.section}>
            {ITEMS.map((item, index) => (
              <View key={item.key}>
                <View style={styles.row}>
                  <View style={styles.rowIcon}>
                    <Ionicons name={item.icon} size={18} color={COLORS.accent} />
                  </View>
                  <View style={styles.rowContent}>
                    <Text style={styles.rowTitle}>{item.title}</Text>
                    <Text style={styles.rowDesc}>{item.description}</Text>
                  </View>
                  <Switch
                    value={preferences[item.key]}
                    onValueChange={() => toggle(item.key)}
                    disabled={saving === item.key}
                    trackColor={{ false: COLORS.border, true: COLORS.accent + 'AA' }}
                    thumbColor={preferences[item.key] ? COLORS.accent : COLORS.textMuted}
                    ios_backgroundColor={COLORS.border}
                  />
                </View>
                {index < ITEMS.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </View>

          <Text style={styles.footnote}>
            Bildirimleri tamamen kapatmak için cihaz ayarlarından uygulama bildirimlerini devre dışı bırakabilirsiniz.
          </Text>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  title: {
    fontSize: FONT.xl,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  scrollContent: {
    paddingBottom: SAFE_BOTTOM + SPACE.xl,
    paddingTop: SPACE.md,
  },
  sectionTitle: {
    fontSize: FONT.xs,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: SPACE.lg,
    marginBottom: SPACE.xs,
    marginTop: SPACE.md,
  },
  section: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    marginHorizontal: SPACE.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    gap: SPACE.md,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent + '18',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowContent: {
    flex: 1,
  },
  rowTitle: {
    fontSize: FONT.md,
    fontWeight: WEIGHT.medium,
    color: COLORS.textPrimary,
  },
  rowDesc: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginLeft: SPACE.lg + 34 + SPACE.md,
  },
  footnote: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingHorizontal: SPACE.xl,
    marginTop: SPACE.lg,
    lineHeight: 18,
  },
})
