import { View, StyleSheet, Dimensions } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOW } from '../constants/theme';

const { width } = Dimensions.get('window');

export default function PostCardSkeleton() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar} />
        <View style={styles.headerText}>
          <View style={styles.line1} />
          <View style={styles.line2} />
        </View>
      </View>
      <View style={styles.media} />
      <View style={styles.actions}>
        <View style={styles.actionItem} />
        <View style={styles.actionItem} />
      </View>
      <View style={styles.titleLine} />
      <View style={styles.descLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.card,
    marginBottom: SPACING.lg,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    ...SHADOW.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.borderLight },
  headerText: { flex: 1, marginLeft: SPACING.md },
  line1: { width: 120, height: 12, backgroundColor: COLORS.borderLight, borderRadius: 4, marginBottom: 6 },
  line2: { width: 80, height: 10, backgroundColor: COLORS.borderLight, borderRadius: 4 },
  media: { width: width - 32, height: width - 32, backgroundColor: COLORS.borderLight },
  actions: { flexDirection: 'row', padding: SPACING.md, gap: SPACING.lg },
  actionItem: { width: 40, height: 24, backgroundColor: COLORS.borderLight, borderRadius: 4 },
  titleLine: {
    height: 14, marginHorizontal: SPACING.md, marginBottom: SPACING.sm,
    backgroundColor: COLORS.borderLight, borderRadius: 4,
  },
  descLine: {
    height: 12, marginHorizontal: SPACING.md, marginBottom: SPACING.lg,
    width: '80%', backgroundColor: COLORS.borderLight, borderRadius: 4,
  },
});
