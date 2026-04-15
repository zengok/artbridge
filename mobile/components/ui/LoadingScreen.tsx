import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { COLORS, SPACE, FONT, WEIGHT } from '../../constants/theme';

interface Props {
  message?: string;
  fullScreen?: boolean;
}

export default function LoadingScreen({ message, fullScreen = true }: Props) {
  return (
    <View style={[styles.container, fullScreen && styles.fullScreen]}>
      <ActivityIndicator size="large" color={COLORS.accent} />
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACE.xl,
  },
  fullScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  message: {
    fontSize: FONT.sm, color: COLORS.textSecondary, fontWeight: WEIGHT.medium,
    marginTop: SPACE.md,
  },
});
