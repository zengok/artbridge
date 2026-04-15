import React, { useRef, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  StatusBar,
  ViewToken,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated'
import AppButton from '../../components/ui/AppButton'
import { COLORS, FONT, WEIGHT, RADIUS, SPACE } from '../../constants/theme'

const { width } = Dimensions.get('window')

interface Slide {
  key: string
  emoji: string
  title: string
  description: string
  circleColor: string
  circleColor2: string
}

const SLIDES: Slide[] = [
  {
    key: '1',
    emoji: '🎨',
    title: 'Sanatını Dünyayla Paylaş',
    description: 'Müzik, dans, resim ve daha fazlasını topluluğunla keşfet',
    circleColor: '#E94560',
    circleColor2: '#FF6B8A',
  },
  {
    key: '2',
    emoji: '⭐',
    title: 'Aylık Sıralamada Yüksel',
    description: 'En çok beğenilen sanatçılar her ay öne çıkar ve ödüllendirilir',
    circleColor: '#F5A623',
    circleColor2: '#FFD080',
  },
  {
    key: '3',
    emoji: '🤝',
    title: 'Sanat Topluluğuna Katıl',
    description: 'Türkiye genelindeki sanatçılarla bağlantı kur, ilham al ve ilham ver',
    circleColor: '#9B59B6',
    circleColor2: '#C39BD3',
  },
]

export default function Onboarding() {
  const router = useRouter()
  const flatRef = useRef<FlatList>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const scrollX = useSharedValue(0)

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setActiveIndex(viewableItems[0].index)
        scrollX.value = withSpring(viewableItems[0].index * width)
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
  const activeSlide = SLIDES[activeIndex]

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Renkli gradient daire arka plan */}
      <View style={[styles.bgCircleLarge, { backgroundColor: activeSlide.circleColor + '18' }]} />
      <View style={[styles.bgCircleSmall, { backgroundColor: activeSlide.circleColor2 + '10' }]} />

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
        removeClippedSubviews
        maxToRenderPerBatch={3}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            {/* Renkli halo daire */}
            <View style={[styles.emojiBg, { backgroundColor: item.circleColor + '22', borderColor: item.circleColor + '44' }]}>
              <View style={[styles.emojiInner, { backgroundColor: item.circleColor + '15' }]}>
                <Text style={styles.emoji}>{item.emoji}</Text>
              </View>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
      />

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((slide, i) => {
          const dotStyle = useAnimatedStyle(() => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width]
            const dotWidth = interpolate(scrollX.value, inputRange, [8, 24, 8], Extrapolation.CLAMP)
            const opacity = interpolate(scrollX.value, inputRange, [0.4, 1, 0.4], Extrapolation.CLAMP)
            return {
              width: dotWidth,
              opacity,
              backgroundColor: i === activeIndex ? activeSlide.circleColor : COLORS.border,
            }
          })
          return <Animated.View key={slide.key} style={[styles.dot, dotStyle]} />
        })}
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
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },

  // Arka plan gradient daireler
  bgCircleLarge: {
    position: 'absolute',
    width: width * 1.2,
    height: width * 1.2,
    borderRadius: width * 0.6,
    top: -width * 0.3,
    left: -width * 0.1,
  },
  bgCircleSmall: {
    position: 'absolute',
    width: width * 0.7,
    height: width * 0.7,
    borderRadius: width * 0.35,
    bottom: -width * 0.1,
    right: -width * 0.2,
  },

  skip: {
    alignSelf: 'flex-end',
    padding: SPACE.md,
    paddingRight: SPACE.lg,
  },
  skipText: {
    color: COLORS.textSecondary,
    fontSize: FONT.sm,
  },

  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACE.xl,
    paddingBottom: SPACE.xl,
    gap: SPACE.lg,
  },

  // Emoji ile renkli halo dairesi
  emojiBg: {
    width: 160,
    height: 160,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACE.sm,
  },
  emojiInner: {
    width: 120,
    height: 120,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 56,
  },

  title: {
    fontSize: FONT.xxl,
    fontWeight: WEIGHT.bold,
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 32,
  },
  description: {
    fontSize: FONT.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },

  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: SPACE.lg,
    paddingHorizontal: SPACE.lg,
  },
  dot: {
    height: 8,
    borderRadius: RADIUS.full,
  },

  buttons: {
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.xl,
    gap: SPACE.sm,
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: SPACE.sm,
  },
  loginLinkText: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
  },
  loginLinkBold: {
    color: COLORS.accent,
    fontWeight: WEIGHT.semibold,
  },
})
