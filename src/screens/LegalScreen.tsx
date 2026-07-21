import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { LegalDoc } from '../legal/content';
import { colors, radius, spacing } from '../theme';

/**
 * KVKK Aydınlatma Metni / Gizlilik Politikası için tam ekran okuma görünümü —
 * ReportPreviewScreen ile aynı başlık+Kapat şablonu (bkz. ReportPreviewScreen.tsx).
 */
export default function LegalScreen({ doc, onClose }: { doc: LegalDoc; onClose: () => void }) {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>{doc.title}</Text>
        <Pressable onPress={onClose} hitSlop={12}><Text style={styles.close}>Kapat</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.updatedAt}>Son güncelleme: {doc.updatedAt}</Text>
        {doc.sections.map((s) => (
          <View key={s.heading} style={styles.section}>
            <Text style={styles.heading}>{s.heading}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  title: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  close: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  scroll: { padding: spacing.lg },
  updatedAt: { color: colors.textMuted, fontSize: 11, marginBottom: spacing.lg },
  section: {
    marginBottom: spacing.lg, paddingBottom: spacing.lg,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.md,
  },
  heading: { color: colors.primary, fontSize: 13, fontWeight: '700', marginBottom: spacing.sm },
  body: { color: colors.textSecondary, fontSize: 13, lineHeight: 20 },
});
