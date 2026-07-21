import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api, ApiError } from '../api/client';
import type { RiskGranularity } from '../api/types';
import { colors, radius, spacing } from '../theme';

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

function periodLabel(period: string, granularity: string): string {
  if (granularity === 'yearly') return `${period} Yılı`;
  const [y, m] = period.split('-');
  return `${MONTHS[Number(m) - 1] ?? m} ${y}`;
}

interface PeriodItem { id: string; period: string; granularity: string; updatedAt: string }

/**
 * Kayıtlı değerlendirme dönemlerini (aylık/yıllık, her biri firma+dönem
 * başına ayrı saklanır — bkz. lib/repositories/appRiskAssessment.repository.ts)
 * listeler; bir döneme dokunmak Analiz sekmesine o dönemle geçer. Bütçe'nin
 * PeriodsTab'ından farkı: dönem-karşılaştırma özelliği kasıtlı olarak
 * yoktur — risk-app tarafında henüz bir karşılaştırma raporu endpoint'i
 * bulunmuyor. Yıl çipleri + arama kutusu, çok sayıda dönem arasında hızlı
 * gezinmek için.
 */
export default function PeriodsTab({ companyId, onJumpToPeriod, onShowReport }: {
  companyId: string;
  onJumpToPeriod: (period: string, granularity: RiskGranularity) => void;
  onShowReport: (html: string) => void;
}) {
  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<string | null>(null);
  const [pdfLoadingId, setPdfLoadingId] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    api.listPeriods(companyId)
      .then((res) => { if (alive) setPeriods([...res.plans].sort((a, b) => b.period.localeCompare(a.period))); })
      .catch((e) => { if (alive) setError(e instanceof ApiError ? e.message : 'Dönemler yüklenemedi.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [companyId]);

  const years = useMemo(() => Array.from(new Set(periods.map((p) => p.period.slice(0, 4)))).sort((a, b) => b.localeCompare(a)), [periods]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return periods.filter((p) => {
      if (yearFilter && !p.period.startsWith(yearFilter)) return false;
      if (!q) return true;
      const label = periodLabel(p.period, p.granularity).toLocaleLowerCase('tr-TR');
      return label.includes(q) || p.period.includes(q);
    });
  }, [periods, query, yearFilter]);

  const viewPdf = async (p: PeriodItem) => {
    setPdfError('');
    setPdfLoadingId(p.id);
    try {
      const { html } = await api.getRiskReport(companyId, p.period);
      onShowReport(html);
    } catch (e) {
      setPdfError(e instanceof ApiError ? e.message : 'PDF rapor oluşturulamadı.');
    } finally {
      setPdfLoadingId(null);
    }
  };

  if (loading) return <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />;

  return (
    <View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {periods.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Henüz kayıtlı dönem yok</Text>
          <Text style={styles.emptyText}>&quot;Analiz&quot; sekmesinden finansal verilerinizi girip kaydettiğinizde dönemler burada listelenir.</Text>
        </View>
      ) : (
        <>
          <TextInput
            style={styles.searchInput}
            placeholder="Ara: örn. Temmuz 2026 veya 2026-07"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {years.length > 1 && (
            <View style={styles.yearChips}>
              <Pressable style={[styles.yearChip, yearFilter === null && styles.yearChipActive]} onPress={() => setYearFilter(null)}>
                <Text style={[styles.yearChipText, yearFilter === null && styles.yearChipTextActive]}>Tümü</Text>
              </Pressable>
              {years.map((y) => (
                <Pressable key={y} style={[styles.yearChip, yearFilter === y && styles.yearChipActive]} onPress={() => setYearFilter(y === yearFilter ? null : y)}>
                  <Text style={[styles.yearChipText, yearFilter === y && styles.yearChipTextActive]}>{y}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={styles.hint}>Görüntülemek için bir döneme dokunun.</Text>
          {pdfError ? <Text style={styles.error}>{pdfError}</Text> : null}
          {filtered.length === 0 ? (
            <Text style={styles.hint}>Aramayla eşleşen dönem bulunamadı.</Text>
          ) : filtered.map((p) => (
            <View key={p.id} style={styles.row}>
              <Pressable style={styles.rowBody} onPress={() => onJumpToPeriod(p.period, p.granularity as RiskGranularity)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{periodLabel(p.period, p.granularity)}</Text>
                  <Text style={styles.rowSub}>{p.granularity === 'yearly' ? 'Yıllık' : 'Aylık'} · Güncelleme: {new Date(p.updatedAt).toLocaleDateString('tr-TR')}</Text>
                </View>
                <Text style={styles.rowLink}>Görüntüle ›</Text>
              </Pressable>
              <Pressable style={styles.pdfChip} onPress={() => viewPdf(p)} disabled={pdfLoadingId === p.id} hitSlop={6}>
                {pdfLoadingId === p.id ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.pdfChipText}>PDF</Text>}
              </Pressable>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, fontSize: 13, marginBottom: spacing.md },
  hint: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.md },

  empty: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center' },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm, textAlign: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 19 },

  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: spacing.md, marginBottom: spacing.sm,
  },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  rowTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  rowSub: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  rowLink: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  pdfChip: { borderWidth: 1, borderColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6, minWidth: 40, alignItems: 'center' },
  pdfChipText: { color: colors.primary, fontSize: 11, fontWeight: '700' },

  searchInput: {
    backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, color: colors.textPrimary, fontSize: 13,
    marginBottom: spacing.sm,
  },
  yearChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.sm },
  yearChip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 6 },
  yearChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  yearChipText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  yearChipTextActive: { color: colors.bgDark, fontWeight: '700' },
});
