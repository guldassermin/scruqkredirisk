import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

export default function StageSection({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {children}
      <View style={styles.noteBox}>
        <Text style={styles.noteLabel}>Analist Notu</Text>
        <Text style={styles.noteText}>{note}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md },
  title: { color: colors.primary, fontSize: 15, fontWeight: '700', marginBottom: spacing.sm },
  noteBox: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  noteLabel: { color: colors.textMuted, fontSize: 10, textTransform: 'uppercase', marginBottom: 2 },
  noteText: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
});
