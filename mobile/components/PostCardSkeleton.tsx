/**
 * PostCardSkeleton.tsx — Shimmer animasyonlu PostCard yükleme iskeleti
 * PostCard layout'unu birebir taklit eder: header, caption, media, actions
 */
import { View, StyleSheet, Dimensions } from 'react-native'
import Shimmer from './ui/Shimmer'
import { COLORS, SPACE, RADIUS } from '../constants/theme'

const { width: W } = Dimensions.get('window')
const MEDIA_H = W * 0.75

export default function PostCardSkeleton() {
  return (
    <View style={styles.card}>
      {/* ── Header ── */}
      <View style={styles.header}>
        {/* Avatar dairesi */}
        <Shimmer width={40} height={40} borderRadius={20} />

        {/* İsim + kullanıcı adı satırları */}
        <View style={styles.headerMeta}>
          <Shimmer width={130} height={12} borderRadius={4} />
          <Shimmer
            width={90}
            height={10}
            borderRadius={4}
            style={{ marginTop: 6 }}
          />
        </View>

        {/* Sağ: kategori badge + bookmark placeholder */}
        <View style={styles.headerRight}>
          <Shimmer width={64} height={22} borderRadius={RADIUS.full} />
          <Shimmer width={20} height={20} borderRadius={4} style={{ marginLeft: SPACE.sm }} />
        </View>
      </View>

      {/* ── Caption ── */}
      <View style={styles.caption}>
        <Shimmer width="80%" height={13} borderRadius={4} />
        <Shimmer
          width="60%"
          height={11}
          borderRadius={4}
          style={{ marginTop: 6 }}
        />
      </View>

      {/* ── Media ── */}
      <Shimmer width={W} height={MEDIA_H} borderRadius={0} />

      {/* ── Divider ── */}
      <View style={styles.divider} />

      {/* ── Actions (3'lü buton satırı) ── */}
      <View style={styles.actions}>
        <View style={styles.actionBtn}>
          <Shimmer width={20} height={20} borderRadius={4} />
          <Shimmer width={36} height={11} borderRadius={4} style={{ marginLeft: 6 }} />
        </View>
        <View style={styles.actionBtn}>
          <Shimmer width={20} height={20} borderRadius={4} />
          <Shimmer width={54} height={11} borderRadius={4} style={{ marginLeft: 6 }} />
        </View>
        <View style={styles.actionBtn}>
          <Shimmer width={20} height={20} borderRadius={4} />
          <Shimmer width={36} height={11} borderRadius={4} style={{ marginLeft: 6 }} />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bgCard,
    marginBottom: SPACE.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
  },
  headerMeta: {
    flex: 1,
    marginLeft: SPACE.md,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  caption: {
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.sm,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.sm,
    paddingVertical: SPACE.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
