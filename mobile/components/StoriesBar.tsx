/**
 * StoriesBar.tsx — Feed üstündeki yatay hikaye şeridi
 * - Kendi hikayeni ekle butonu
 * - Okunmamış: renkli halka, okunmuş: gri halka
 * - Sıfır hikaye varsa null döner (hiç render olmaz)
 */
import { useEffect, useState, useCallback } from 'react'
import {
  ScrollView, TouchableOpacity, View, Text, StyleSheet,
  ActivityIndicator,
} from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { storyService, StoryGroup } from '../services/story.service'
import { useAuthStore } from '../store/authStore'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../constants/theme'

interface Props {
  onRefresh?: () => void
}

export default function StoriesBar({ onRefresh }: Props) {
  const router = useRouter()
  const { user } = useAuthStore()
  const [groups, setGroups] = useState<StoryGroup[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const data = await storyService.getFeedStories()
      setGroups(data)
    } catch (err) {
      if (__DEV__) console.error('[STORIES BAR]', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // Yenileme prop'u bağla
  useEffect(() => {
    if (onRefresh !== undefined) load()
  }, [onRefresh])

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="small" color={COLORS.accent} />
      </View>
    )
  }

  // Hiç story yoksa sadece "Ekle" butonu göster (kendi hikayesi olmayabilir)
  const avatarUri = user?.avatarUrl
    ? user.avatarUrl
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.displayName ?? 'U')}&background=1A1A2E&color=fff&size=80`

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}
        bounces={false}
      >
        {/* Kendi hikayen — "+" butonu */}
        <TouchableOpacity
          style={styles.item}
          onPress={() => router.push('/story/create' as any)}
          activeOpacity={0.7}
        >
          <View style={styles.ownRing}>
            <Image
              source={{ uri: avatarUri }}
              style={styles.avatar}
              contentFit="cover"
              transition={150}
            />
            <View style={styles.addBadge}>
              <Ionicons name="add" size={13} color="#fff" />
            </View>
          </View>
          <Text style={styles.label} numberOfLines={1}>Hikayem</Text>
        </TouchableOpacity>

        {/* Diğer kullanıcıların hikayeleri */}
        {groups
          .filter((g) => g.user.id !== user?.id) // kendi grubunu tekrar gösterme
          .map((group) => {
            const uri = group.user.avatarUrl
              ? group.user.avatarUrl
              : `https://ui-avatars.com/api/?name=${encodeURIComponent(group.user.displayName)}&background=1A1A2E&color=fff&size=80`

            return (
              <TouchableOpacity
                key={group.user.id}
                style={styles.item}
                onPress={() => router.push(`/story/${group.user.id}` as any)}
                activeOpacity={0.7}
              >
                <View style={[styles.ring, group.hasUnread ? styles.ringUnread : styles.ringRead]}>
                  <Image
                    source={{ uri }}
                    style={styles.avatar}
                    contentFit="cover"
                    transition={150}
                  />
                </View>
                <Text style={styles.label} numberOfLines={1}>
                  {group.user.displayName.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            )
          })}
      </ScrollView>
      <View style={styles.separator} />
    </View>
  )
}

const AVATAR_SIZE = 62
const RING_SIZE = AVATAR_SIZE + 6

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.bg,
  },
  loadingWrap: {
    height: 92,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.md,
    gap: SPACE.md,
  },
  item: {
    alignItems: 'center',
    gap: SPACE.xs,
    width: RING_SIZE,
  },
  // Kendi hikayesi (gradient-like border)
  ownRing: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  // Başka kullanıcı: okunmamış
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RADIUS.full,
    borderWidth: 2.5,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 2,
  },
  ringUnread: {
    borderColor: COLORS.accent,
  },
  ringRead: {
    borderColor: COLORS.textMuted,
    opacity: 0.7,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
  },
  addBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.bg,
  },
  label: {
    fontSize: FONT.xs,
    color: COLORS.textSecondary,
    fontWeight: WEIGHT.medium,
    maxWidth: RING_SIZE,
    textAlign: 'center',
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.divider,
  },
})
