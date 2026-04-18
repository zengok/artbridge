import { useRef, useEffect } from 'react'
import {
  View, Text, StyleSheet, ActivityIndicator,
  TouchableOpacity, ScrollView, StatusBar,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { usePost } from '../../hooks/usePosts'
import PostCard from '../../components/PostCard'
import { CommentSheet } from '../../components/CommentSheet'
import { postService } from '../../services/post.service'
import { COLORS, FONT, WEIGHT, SPACE, RADIUS } from '../../constants/theme'

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const commentRef = useRef<BottomSheetModal>(null)

  const { data: post, isLoading, isError } = usePost(id as string, !!id)

  // Gönderi açıldığında viewCount artır
  useEffect(() => {
    if (id) {
      postService.incrementView(id as string)
    }
  }, [id])

  const Header = (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>Gönderi</Text>
      <View style={styles.headerSpacer} />
    </View>
  )

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        {Header}
        <ActivityIndicator size="large" color={COLORS.accent} style={{ marginTop: 80 }} />
      </SafeAreaView>
    )
  }

  if (isError || !post) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        {Header}
        <View style={styles.errorState}>
          <Ionicons name="alert-circle-outline" size={52} color={COLORS.textMuted} />
          <Text style={styles.errorText}>Gönderi bulunamadı</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => router.back()}>
            <Text style={styles.retryText}>Geri Dön</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      {Header}

      <ScrollView showsVerticalScrollIndicator={false}>
        <PostCard
          post={post}
          onComment={() => commentRef.current?.present()}
          onUserPress={(userId: string) => router.push(`/user/${userId}`)}
        />
      </ScrollView>

      <CommentSheet ref={commentRef} postId={post.id} />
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
  headerTitle: {
    fontSize: FONT.lg,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
  },
  headerSpacer: { width: 36 },
  errorState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.md,
    paddingBottom: 60,
  },
  errorText: {
    fontSize: FONT.md,
    color: COLORS.textMuted,
  },
  retryBtn: {
    marginTop: SPACE.sm,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
  },
  retryText: {
    fontSize: FONT.sm,
    fontWeight: WEIGHT.semibold,
    color: COLORS.textOnAccent,
  },
})
