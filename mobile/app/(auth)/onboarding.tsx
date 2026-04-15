import React, { useRef, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
  StatusBar,
  ViewToken,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'
import { typography } from '../../constants/typography'
import { spacing } from '../../constants/spacing'
import AppButton from '../../components/ui/AppButton'

const { width } = Dimensions.get('window')

const SLIDES = [
  {
    key: '1',
    emoji: '🎨',
    title: 'Sanatını Dünyayla Paylaş',
    description: 'Müzik, dans, resim ve daha fazlasını topluluğunla keşfet',
  },
  {
    key: '2',
    emoji: '⭐',
    title: 'Aylık Sıralamada Yüksel',
    description: 'En çok beğenilen sanatçılar her ay öne çıkar ve ödüllendirilir',
  },
  {
    key: '3',
    emoji: '🤝',
    title: 'Sanat Topluluğuna Katıl',
    description: "Türkiye genelindeki sanatçılarla bağlantı kur, ilham al ve ilham ver",
  },
]

export default function Onboarding() {
  const router = useRouter()
  const flatRef = useRef<FlatList>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setActiveIndex(viewableItems[0].index)
      }
    }
  ).current

  const goNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      flatRef.current?.scrollToIndex({ index: activeIndex + 1 })
    }
  }

  const goToLogin = () => router.replace('/(auth)/login')
  const goToRegister = () => router.replace('/(auth)/register')

  const isLast = activeIndex === SLIDES.length - 1

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* Skip */}
      {!isLast && (
        <TouchableOpacity style={styles.skip} onPress={goToLogin} accessibilityLabel="Atla">
          <Text style={styles.skipText}>Atla</Text>
        </TouchableOpacity>
      )}

      {/* Slides */}
      <FlatList
        ref={flatRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
      />

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, i === activeIndex ? styles.dotActive : styles.dotInactive]}
          />
        ))}
      </View>

      {/* Buttons */}
      <View style={styles.buttons}>
        {isLast ? (
          <>
            <AppButton title="Başla" onPress={goToRegister} variant="primary" fullWidth />
            <TouchableOpacity onPress={goToLogin} style={styles.loginLink} accessibilityRole="button">
              <Text style={styles.loginLinkText}>
                Zaten hesabın var mı?{' '}
                <Text style={styles.loginLinkBold}>Giriş Yap</Text>
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <AppButton title="İleri" onPress={goNext} variant="secondary" fullWidth />
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  skip: { alignSelf: 'flex-end', padding: spacing.md },
  skipText: { color: colors.textSecondary, fontSize: 15 },
  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  emoji: { fontSize: 80, marginBottom: spacing.lg },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 34,
  },
  description: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: spacing.lg },
  dot: { height: 8, borderRadius: 4 },
  dotActive: { width: 24, backgroundColor: colors.accent },
  dotInactive: { width: 8, backgroundColor: colors.border },
  buttons: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm },
  loginLink: { alignItems: 'center', paddingVertical: spacing.sm },
  loginLinkText: { fontSize: 15, color: colors.textSecondary },
  loginLinkBold: { color: colors.primary, fontWeight: '600' },
})
