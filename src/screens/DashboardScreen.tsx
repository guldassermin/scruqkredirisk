import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ApiError } from '../api/client';
import type { Band, FinancialInput, MetricUnit, RiskAnalysis, RiskGranularity, SectorType, TriggeredRule } from '../api/types';
import { colors, radius, spacing } from '../theme';
import StageSection from '../components/StageSection';
import StatusBadge from '../components/StatusBadge';
import NumericField from '../components/NumericField';
import PeriodsTab from '../components/PeriodsTab';
import { SECTOR_FIELDS } from '../sectorFields';

const fmt = (n: number) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

const BAND_TONE: Record<Band, 'success' | 'warning' | 'danger'> = {
  guvenli: 'success', izleme: 'warning', kritik: 'danger',
};
const BAND_LABEL: Record<Band, string> = { guvenli: 'Güvenli', izleme: 'İzleme', kritik: 'Kritik' };

const SEVERITY_TONE: Record<TriggeredRule['severity'], 'success' | 'warning' | 'danger'> = {
  kritik: 'danger', uyari: 'warning', firsat: 'success',
};
const SEVERITY_LABEL: Record<TriggeredRule['severity'], string> = { kritik: 'Kritik', uyari: 'Uyarı', firsat: 'Fırsat' };

function formatMetricValue(unit: MetricUnit, value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  switch (unit) {
    case 'pct': return `%${(value * 100).toFixed(1)}`;
    case 'day': return `${value.toFixed(0)} gün`;
    case 'year': return `${value.toFixed(1)} yıl`;
    case 'currency': return fmt(value);
    case 'multiple': return `${value.toFixed(2)}x`;
    default: return value.toFixed(2);
  }
}

function scoreColor(score: number): string {
  if (score >= 70) return colors.success;
  if (score >= 40) return colors.warning;
  return colors.danger;
}

const FIELD_LABELS: { key: keyof Omit<FinancialInput, 'sectorFields'>; label: string; hint?: string }[] = [
  { key: 'donenVarliklar', label: 'Dönen Varlıklar' },
  { key: 'kisaVadeliYukumluluk', label: 'Kısa Vadeli Yükümlülükler' },
  { key: 'uzunVadeliYukumluluk', label: 'Uzun Vadeli Yükümlülükler' },
  { key: 'toplamAktif', label: 'Toplam Aktif (Varlıklar)' },
  { key: 'ozkaynak', label: 'Özkaynak' },
  { key: 'dagitilmamisKar', label: 'Dağıtılmamış Kârlar (Geçmiş Yıl)' },
  { key: 'fvök', label: 'FVÖK (Faiz ve Vergi Öncesi Kâr)' },
  { key: 'netSatislar', label: 'Net Satışlar' },
  { key: 'netKar', label: 'Net Kâr' },
  { key: 'amortisman', label: 'Amortisman ve İtfa Payları' },
  { key: 'yillikAnaparaFaizOdemesi', label: 'Yıllık Anapara + Faiz Ödemesi', hint: 'Borç servisi — DSCR hesaplamasında kullanılır' },
  { key: 'ortalamaStok', label: 'Ortalama Stok' },
  { key: 'smm', label: 'Satılan Malın Maliyeti (SMM)' },
  { key: 'ticariAlacaklar', label: 'Ticari Alacaklar' },
  { key: 'ticariBorclar', label: 'Ticari Borçlar' },
  { key: 'enBuyuk3MusteriPayi', label: 'En Büyük 3 Müşterinin Ciro Payı (0-1)', hint: 'Örn: 0.35 = %35' },
];

function emptyFinancialInput(): Record<string, string> {
  const base: Record<string, string> = {};
  FIELD_LABELS.forEach((f) => { base[f.key] = '0'; });
  return base;
}

const thisMonth = () => new Date().toISOString().slice(0, 7);
const thisYear = () => String(new Date().getFullYear());

function shiftPeriod(period: string, granularity: RiskGranularity, dir: 1 | -1): string {
  if (granularity === 'yearly') return String(Number(period) + dir);
  const [y, m] = period.split('-').map(Number);
  const d = new Date(y, m - 1 + dir, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function DashboardScreen({ companyId, companyName, companySector, onBack, onShowReport }: {
  companyId: string;
  companyName: string;
  companySector: SectorType;
  onBack: () => void;
  onShowReport: (html: string) => void;
}) {
  const [granularity, setGranularity] = useState<RiskGranularity>('monthly');
  const [period, setPeriod] = useState(thisMonth());
  const [analysis, setAnalysis] = useState<RiskAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [editMode, setEditMode] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>(emptyFinancialInput());
  const [sectorFieldValues, setSectorFieldValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'analiz' | 'pdf' | 'donemler'>('analiz');
  const [loadingReport, setLoadingReport] = useState(false);

  const sectorFieldDefs = SECTOR_FIELDS[companySector] ?? [];

  const load = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const data = await api.getAssessment(companyId, period);
      setAnalysis(data.analysis);
      const input = data.assessment?.financialInput;
      if (input) {
        const next: Record<string, string> = {};
        FIELD_LABELS.forEach((f) => { next[f.key] = String(input[f.key] ?? 0); });
        setFields(next);
        const sf: Record<string, string> = {};
        Object.entries(input.sectorFields ?? {}).forEach(([k, v]) => { sf[k] = String(v); });
        setSectorFieldValues(sf);
      } else {
        setFields(emptyFinancialInput());
        setSectorFieldValues({});
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Sunucuya ulaşılamadı.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [companyId, period]);

  useEffect(() => { setEditMode(false); load(); }, [load]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const raw: Record<string, number> = {};
      FIELD_LABELS.forEach((f) => { raw[f.key] = Number(fields[f.key]) || 0; });
      const financialInput = raw as unknown as FinancialInput;
      const sectorFields: Record<string, number> = {};
      sectorFieldDefs.forEach((f) => { sectorFields[f.key] = Number(sectorFieldValues[f.key]) || 0; });
      if (sectorFieldDefs.length > 0) financialInput.sectorFields = sectorFields;

      const data = await api.saveAssessment({ companyId, granularity, period, financialInput });
      setAnalysis(data.analysis);
      setEditMode(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  const showReport = async () => {
    setError('');
    setLoadingReport(true);
    try {
      const { html } = await api.getRiskReport(companyId, period);
      onShowReport(html);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'PDF rapor oluşturulamadı.');
    } finally {
      setLoadingReport(false);
    }
  };

  const jumpToPeriod = (p: string, g: RiskGranularity) => {
    setGranularity(g);
    setPeriod(p);
    setTab('analiz');
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Pressable onPress={onBack} hitSlop={8}><Text style={styles.backLink}>‹ Firmalar</Text></Pressable>
            <Text style={styles.title}>{companyName}</Text>
            <Text style={styles.sub}>Kredi Risk Değerlendirmesi</Text>
          </View>
        </View>

        <View style={styles.periodBar}>
          <View style={styles.granToggle}>
            {(['monthly', 'yearly'] as const).map((g) => (
              <Pressable
                key={g}
                style={[styles.granChip, granularity === g && styles.granChipActive]}
                onPress={() => { setGranularity(g); setPeriod(g === 'monthly' ? thisMonth() : thisYear()); }}
              >
                <Text style={[styles.granChipText, granularity === g && styles.granChipTextActive]}>{g === 'monthly' ? 'Aylık' : 'Yıllık'}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.periodNav}>
            <Pressable onPress={() => setPeriod((p) => shiftPeriod(p, granularity, -1))} hitSlop={8}>
              <Text style={styles.navArrow}>‹</Text>
            </Pressable>
            <Text style={styles.periodLabel}>{period}</Text>
            <Pressable onPress={() => setPeriod((p) => shiftPeriod(p, granularity, 1))} hitSlop={8}>
              <Text style={styles.navArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.tabBar}>
          {([{ key: 'analiz', label: 'Analiz' }, { key: 'pdf', label: 'PDF Rapor' }, { key: 'donemler', label: 'Dönemler' }] as const).map((t) => (
            <Pressable key={t.key} style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]} onPress={() => setTab(t.key)}>
              <Text style={[styles.tabBtnText, tab === t.key && styles.tabBtnTextActive]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        {tab === 'donemler' ? (
          <PeriodsTab companyId={companyId} onJumpToPeriod={jumpToPeriod} onShowReport={onShowReport} />
        ) : tab === 'pdf' ? (
          <View style={styles.pdfPanel}>
            <Text style={styles.pdfTitle}>PDF Kredi Risk Raporu</Text>
            <Text style={styles.pdfText}>
              {companyName} — {period} dönemi için sektörel metrik değerlendirmesi, risk/bildirim kuralları ve stres
              testi sonuçlarının tamamını içeren, canlı verilerden oluşturulan raporu önce tam ekran önizleyip, sonra
              paylaşabilir ya da doğrudan yazdırabilirsiniz.
            </Text>
            {!analysis ? (
              <Text style={styles.pdfWarn}>Bu dönem için henüz finansal veri yok — önce &quot;Analiz&quot; sekmesinden verilerinizi girin.</Text>
            ) : (
              <Pressable style={styles.pdfBtn} onPress={showReport} disabled={loadingReport}>
                {loadingReport ? <ActivityIndicator color={colors.bgDark} /> : <Text style={styles.pdfBtnText}>Raporu Önizle</Text>}
              </Pressable>
            )}
          </View>
        ) : (
        <>
        <Pressable style={styles.editToggle} onPress={() => setEditMode((v) => !v)}>
          <Text style={styles.editToggleText}>{editMode ? 'Görüntülemeye Dön' : 'Finansal Verileri Düzenle'}</Text>
        </Pressable>

        {editMode ? (
          <View style={styles.editCard}>
            {FIELD_LABELS.map((f) => (
              <NumericField
                key={f.key}
                label={f.label}
                hint={f.hint}
                value={fields[f.key] ?? '0'}
                onChange={(v) => setFields((prev) => ({ ...prev, [f.key]: v }))}
              />
            ))}
            {sectorFieldDefs.length > 0 && (
              <>
                <Text style={styles.sectorFieldsTitle}>Sektöre Özel Göstergeler</Text>
                {sectorFieldDefs.map((f) => (
                  <NumericField
                    key={f.key}
                    label={f.label}
                    hint={f.hint}
                    value={sectorFieldValues[f.key] ?? '0'}
                    onChange={(v) => setSectorFieldValues((prev) => ({ ...prev, [f.key]: v }))}
                  />
                ))}
              </>
            )}
            <Pressable style={styles.saveBtn} onPress={save} disabled={saving}>
              {saving ? <ActivityIndicator color={colors.bgDark} /> : <Text style={styles.saveBtnText}>Verileri Kaydet</Text>}
            </Pressable>
          </View>
        ) : !analysis ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Bu dönem için henüz veri yok</Text>
            <Text style={styles.emptyText}>&quot;Finansal Verileri Düzenle&quot; ile mali tablo kalemlerinizi girin.</Text>
          </View>
        ) : (
          <>
            <View style={styles.kpiRow}>
              <View style={styles.kpiTile}>
                <Text style={styles.kpiLabel}>Sağlık Skoru</Text>
                <Text style={[styles.kpiValue, { color: scoreColor(analysis.healthScore) }]}>{analysis.healthScore.toFixed(0)}</Text>
              </View>
              <View style={styles.kpiTile}>
                <Text style={styles.kpiLabel}>Sektör</Text>
                <Text style={styles.kpiValueSm}>{analysis.sectorLabel}</Text>
              </View>
              <View style={styles.kpiTile}>
                <Text style={styles.kpiLabel}>Model</Text>
                <Text style={styles.kpiValueSm}>{analysis.zScoreModel}</Text>
              </View>
            </View>

            <StageSection title="1. Sektörel Metrik Değerlendirmesi" note={analysis.note}>
              {analysis.metrics.map((m) => (
                <View key={m.key} style={styles.metricRow}>
                  <View style={styles.metricHeader}>
                    <Text style={styles.metricLabel}>{m.label}</Text>
                    <StatusBadge label={BAND_LABEL[m.band]} tone={BAND_TONE[m.band]} />
                  </View>
                  <Text style={styles.metricSub}>
                    {formatMetricValue(m.unit, m.value)} · ağırlık %{(m.weight * 100).toFixed(0)} · bant skoru {m.bandScore.toFixed(0)}/100
                  </Text>
                </View>
              ))}
            </StageSection>

            <StageSection title="2. Risk ve Bildirim Kuralları" note={`${analysis.triggeredRules.length} kural tetiklendi.`}>
              {analysis.triggeredRules.length === 0 ? (
                <Text style={styles.metricSub}>Bu dönem için tetiklenen bir risk/fırsat kuralı yok.</Text>
              ) : (
                analysis.triggeredRules.map((r) => (
                  <View key={r.id} style={styles.ruleRow}>
                    <StatusBadge label={SEVERITY_LABEL[r.severity]} tone={SEVERITY_TONE[r.severity]} />
                    <Text style={styles.ruleMessage}>{r.message}</Text>
                  </View>
                ))
              )}
            </StageSection>

            <StageSection title="3. Stres Testi Sonuçları" note="Senaryolar mevcut verileriniz üzerinden simüle edilmiştir.">
              {analysis.stressResults.map((s) => (
                <View key={s.id} style={styles.stressRow}>
                  <Text style={styles.metricLabel}>{s.title}</Text>
                  <Text style={styles.metricSub}>{s.description}</Text>
                  <View style={styles.stressGrid}>
                    <View style={styles.stressTile}>
                      <Text style={styles.kpiLabel}>Önce</Text>
                      <Text style={styles.stressValue}>{s.healthScoreBefore.toFixed(0)}</Text>
                    </View>
                    <View style={styles.stressTile}>
                      <Text style={styles.kpiLabel}>Sonra</Text>
                      <Text style={[styles.stressValue, { color: scoreColor(s.healthScoreAfter) }]}>{s.healthScoreAfter.toFixed(0)}</Text>
                    </View>
                    <View style={styles.stressTile}>
                      <Text style={styles.kpiLabel}>Değişim</Text>
                      <Text style={[styles.stressValue, { color: s.delta < 0 ? colors.danger : colors.success }]}>
                        {s.delta >= 0 ? '+' : ''}{s.delta.toFixed(1)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </StageSection>
          </>
        )}
        </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  center: { flex: 1, backgroundColor: colors.bgDark, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  backLink: { color: colors.primary, fontSize: 13, fontWeight: '600', marginBottom: spacing.xs },
  title: { color: colors.textPrimary, fontSize: 20, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
  error: { color: colors.danger, fontSize: 13, marginBottom: spacing.md },

  periodBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  granToggle: { flexDirection: 'row', gap: 6 },
  granChip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 5 },
  granChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  granChipText: { color: colors.textMuted, fontSize: 11 },
  granChipTextActive: { color: colors.bgDark, fontWeight: '700' },
  periodNav: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  navArrow: { color: colors.primary, fontSize: 20, fontWeight: '700', paddingHorizontal: 4 },
  periodLabel: { color: colors.textPrimary, fontSize: 14, fontWeight: '600', minWidth: 56, textAlign: 'center' },

  tabBar: { flexDirection: 'row', backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 3, marginBottom: spacing.md },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.sm },
  tabBtnActive: { backgroundColor: colors.primary },
  tabBtnText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  tabBtnTextActive: { color: colors.bgDark, fontWeight: '700' },

  pdfPanel: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.lg },
  pdfTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm },
  pdfText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: spacing.md },
  pdfWarn: { color: colors.warning, fontSize: 13 },
  pdfBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 13, alignItems: 'center' },
  pdfBtnText: { color: colors.bgDark, fontSize: 14, fontWeight: '700' },

  editToggle: { alignSelf: 'flex-start', borderWidth: 1, borderColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 8, marginBottom: spacing.md },
  editToggleText: { color: colors.primary, fontSize: 13, fontWeight: '700' },

  empty: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center' },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm, textAlign: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 19 },

  editCard: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md },
  sectorFieldsTitle: { color: colors.primary, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginTop: spacing.sm, marginBottom: spacing.sm },
  saveBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center', marginTop: spacing.sm },
  saveBtnText: { color: colors.bgDark, fontSize: 14, fontWeight: '700' },

  kpiRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  kpiTile: { flex: 1, backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center' },
  kpiLabel: { color: colors.textMuted, fontSize: 10, textTransform: 'uppercase' },
  kpiValue: { fontSize: 24, fontWeight: '800', marginTop: 4 },
  kpiValueSm: { color: colors.textPrimary, fontSize: 12, fontWeight: '700', marginTop: 4, textAlign: 'center' },

  metricRow: { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  metricHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  metricLabel: { color: colors.textPrimary, fontSize: 13, fontWeight: '600', flex: 1, paddingRight: spacing.sm },
  metricSub: { color: colors.textMuted, fontSize: 11, lineHeight: 15 },

  ruleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  ruleMessage: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, flex: 1 },

  stressRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  stressGrid: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  stressTile: { flex: 1, backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center' },
  stressValue: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginTop: 2 },
});
