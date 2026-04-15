import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACE, FONT, WEIGHT, RADIUS } from '../../constants/theme';

interface Props {
  icon?: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({ icon = '📭', title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.title}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {actionLabel && onAction && (
        <TouchableOpacity style={styles.button} onPress={onAction}>
          <Text style={styles.buttonText}>{actionLabel}</Text>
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
  icon: { fontSize: 64, marginBottom: SPACE.lg },
  title: { fontSize: FONT.xl, fontWeight: WEIGHT.bold, color: COLORS.textPrimary, textAlign: 'center', marginBottom: SPACE.sm },
  message: {
    fontSize: FONT.sm, color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACE.xl,
    lineHeight: 20,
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
