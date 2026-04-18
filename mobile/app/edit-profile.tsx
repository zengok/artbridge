import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView, StatusBar,
} from 'react-native'
import { Image } from 'expo-image'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import api from '../services/api'
import { userService } from '../services/user.service'
import { useAuthStore } from '../store/authStore'
import { ArtCategory, CATEGORIES } from '../types'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../constants/theme'

const uploadAvatar = async (uri: string): Promise<string> => {
  const filename = uri.split('/').pop() ?? 'avatar.jpg'
  const match = /\.(\w+)$/.exec(filename)
  const ext = match?.[1] ?? 'jpg'
  const type = `image/${ext === 'jpg' ? 'jpeg' : ext}`

  const formData = new FormData()
  formData.append('avatar', { uri, name: filename, type } as any)

  const response = await api.post('/upload/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  })
  return response.data.data.avatarUrl
}

export default function EditProfileScreen() {
  const { user, setUser } = useAuthStore()

  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [localAvatar, setLocalAvatar] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [saving, setSaving] = useState(false)
  const [selectedCategories, setSelectedCategories] = useState<ArtCategory[]>(
    (user as any)?.artCategories ?? []
  )

  const avatarSource = localAvatar
    ? { uri: localAvatar }
    : user?.avatarUrl
      ? { uri: user.avatarUrl }
      : { uri: `https://ui-avatars.com/api/?name=${user?.displayName}&background=1A1A2E&color=fff&size=180` }

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Galeriye erişim izni gerekiyor.')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    })

    if (result.canceled || !result.assets[0]) return

    const uri = result.assets[0].uri
    setLocalAvatar(uri)

    try {
      setUploadingAvatar(true)
      const url = await uploadAvatar(uri)
      const updated = await userService.updateProfile({ avatarUrl: url })
      setUser(updated)
    } catch {
      Alert.alert('Hata', 'Fotoğraf yüklenemedi. Lütfen tekrar deneyin.')
      setLocalAvatar(null)
    } finally {
      setUploadingAvatar(false)
    }
  }

  const toggleCategory = (cat: ArtCategory) => {
    setSelectedCategories((prev: ArtCategory[]) =>
      prev.includes(cat) ? prev.filter((c: ArtCategory) => c !== cat) : [...prev, cat]
    )
  }

  const handleSave = async () => {
    if (!displayName.trim() || displayName.trim().length < 2) {
      Alert.alert('Hata', 'Görünen isim en az 2 karakter olmalı.')
      return
    }

    try {
      setSaving(true)
      const updated = await userService.updateProfile({
        displayName: displayName.trim(),
        bio: bio.trim() || undefined,
        artCategories: selectedCategories,
      })
      setUser(updated)
      router.back()
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as any).response?.data?.message ?? 'Güncellenemedi'
          : 'Güncellenemedi'
      Alert.alert('Hata', msg)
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
        <Text style={styles.headerTitle}>Profili Düzenle</Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={saving}
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
        >
          {saving ? (
            <ActivityIndicator size="small" color={COLORS.textOnAccent} />
          ) : (
            <Text style={styles.saveBtnText}>Kaydet</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            onPress={pickAvatar}
            disabled={uploadingAvatar}
            activeOpacity={0.8}
            style={styles.avatarWrap}
          >
            <Image
              source={avatarSource}
              style={styles.avatar}
              contentFit="cover"
              transition={200}
            />
            <View style={styles.avatarOverlay}>
              {uploadingAvatar ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="camera" size={22} color="#fff" />
              )}
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Fotoğrafı değiştirmek için dokun</Text>
        </View>

        {/* Display Name */}
        <Text style={styles.label}>Görünen İsim</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Adınızı girin"
          placeholderTextColor={COLORS.textMuted}
          maxLength={100}
          returnKeyType="next"
        />

        {/* Bio */}
        <View style={styles.labelRow}>
          <Text style={styles.label}>Biyografi</Text>
          <Text style={styles.charCount}>{bio.length}/150</Text>
        </View>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={bio}
          onChangeText={(t) => setBio(t.slice(0, 150))}
          placeholder="Sanatını ve kendini anlat..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={4}
          maxLength={150}
          textAlignVertical="top"
          returnKeyType="done"
        />

        {/* Art categories */}
        <Text style={styles.label}>Sanat Kategorileri</Text>
        <Text style={styles.sublabel}>İlgi alanlarını seç</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((cat) => {
            const active = selectedCategories.includes(cat.value)
            const catColor = COLORS[cat.value as keyof typeof COLORS] as string
            return (
              <TouchableOpacity
                key={cat.value}
                onPress={() => toggleCategory(cat.value)}
                style={[
                  styles.chip,
                  active && { backgroundColor: catColor + '22', borderColor: catColor },
                ]}
                activeOpacity={0.7}
              >
                <Text style={styles.chipIcon}>{cat.icon}</Text>
                <Text style={[styles.chipLabel, active && { color: catColor, fontWeight: WEIGHT.semibold }]}>
                  {cat.label}
                </Text>
                {active && (
                  <Ionicons name="checkmark-circle" size={14} color={catColor} />
                )}
              </TouchableOpacity>
            )
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },

  // Header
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
  headerTitle: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  saveBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.xs + 2,
    borderRadius: RADIUS.full,
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
    height: 34,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.bold,
    color: COLORS.textOnAccent,
  },

  // Content
  content: {
    paddingHorizontal: SPACE.xl,
    paddingTop: SPACE.xl,
    paddingBottom: SPACE.xxxl,
  },

  // Avatar
  avatarSection: {
    alignItems: 'center',
    marginBottom: SPACE.xl,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.border,
  },
  avatarOverlay: {
    position: 'absolute',
    inset: 0,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarHint: {
    marginTop: SPACE.sm,
    fontSize: FONT.xs,
    color: COLORS.textMuted,
  },

  // Form
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  label: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textSecondary,
    marginBottom: SPACE.sm,
    marginTop: SPACE.lg,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sublabel: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: -SPACE.sm,
    marginBottom: SPACE.sm,
  },
  charCount: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
  },
  input: {
    backgroundColor: COLORS.bgInput,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    fontSize: FONT.md,
    color: COLORS.textPrimary,
  },
  textArea: {
    minHeight: 100,
    paddingTop: SPACE.md,
  },

  // Category chips
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.sm,
    marginTop: SPACE.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
  },
  chipIcon: {
    fontSize: 14,
  },
  chipLabel: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
  },
})
