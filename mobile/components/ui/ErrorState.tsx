import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACE, FONT, WEIGHT, RADIUS } from '../../constants/theme';

interface Props {
  message?: string;
  onRetry?: () => void;
}

export default function ErrorState({
  message = 'Bir şeyler yanlış gitti',
  onRetry,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>😕</Text>
      <Text style={styles.title}>Hata Oluştu</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <TouchableOpacity style={styles.button} onPress={onRetry}>
          <Text style={styles.buttonText}>Tekrar Dene</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACE.xxl,
    minHeight: 300,
  },
  icon: { fontSize: 56, marginBottom: SPACE.lg },
  title: { fontSize: FONT.xl, fontWeight: WEIGHT.bold, color: COLORS.error, marginBottom: SPACE.sm },
  message: {
    fontSize: FONT.sm, color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACE.xl,
    marginBottom: SPACE.lg,
  },
  button: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderRadius: RADIUS.md,
  },
  buttonText: { color: COLORS.textPrimary, fontWeight: WEIGHT.bold, fontSize: 14 },
});
