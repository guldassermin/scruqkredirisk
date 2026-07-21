import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';

// Bant (Güvenli/İzleme/Kritik) ve kural şiddeti (Kritik/Uyarı/Fırsat) — ikisi
// de aynı üç renk tonunu kullanır, bu yüzden tek genel bileşen yeterli.
export type BadgeTone = 'success' | 'warning' | 'danger';

const TONE_COLOR: Record<BadgeTone, string> = {
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
};

export default function StatusBadge({ label, tone }: { label: string; tone: BadgeTone }) {
  const color = TONE_COLOR[tone];
  return (
    <View style={[styles.badge, { backgroundColor: `${color}26`, borderColor: color }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 2 },
  text: { fontSize: 10, fontWeight: '700' },
});
