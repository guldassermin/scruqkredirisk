import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ApiError } from '../api/client';
import type { Company, SectorOption, SectorType } from '../api/types';
import { colors, radius, spacing } from '../theme';

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('tr-TR');

// SCRUQ markası her zaman en üstte sabit — firma listesi bunun altında.
// Her firmanın değerlendirme verisi kendi company_id'si altında izole
// tutulur (bkz. lib/repositories/appRiskAssessment.repository.ts), firmalar
// arası hiçbir paylaşım yoktur. Bütçe'den farkı: firma oluştururken sektör
// SEÇİLİR — hesaplama motoru bu alana göre 12 config'ten doğrusunu seçer.
export default function CompaniesScreen({ email, name, onSelect, onLoggedOut, onShowLegal }: {
  email: string;
  name: string;
  onSelect: (company: Company) => void;
  onLoggedOut: () => void;
  onShowLegal: (doc: 'kvkk' | 'privacy') => void;
}) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [sectors, setSectors] = useState<SectorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [newSector, setNewSector] = useState<SectorType | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const [companiesData, sectorsData] = await Promise.all([api.listCompanies(), api.listSectors()]);
      setCompanies(companiesData.companies);
      setSectors(sectorsData.sectors);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Sunucuya ulaşılamadı.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const logout = async () => {
    await api.logout();
    onLoggedOut();
  };

  const createCompany = async () => {
    const trimmed = newName.trim();
    if (!trimmed || !newSector) return;
    setError('');
    setCreating(true);
    try {
      const data = await api.createCompany(trimmed, newSector);
      if (!data.company) {
        setError(data.error || 'Firma oluşturulamadı.');
        return;
      }
      setCompanies((prev) => [...prev, data.company]);
      setNewName('');
      setNewSector(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Sunucuya ulaşılamadı.');
    } finally {
      setCreating(false);
    }
  };

  const removeCompany = (company: Company) => {
    Alert.alert(
      'Firmayı Sil',
      `"${company.name}" ve bu firmaya ait tüm değerlendirme verisi silinecek. Bu işlem geri alınamaz.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil', style: 'destructive', onPress: async () => {
            try {
              await api.deleteCompany(company.id);
              setCompanies((prev) => prev.filter((c) => c.id !== company.id));
            } catch (e) {
              setError(e instanceof ApiError ? e.message : 'Firma silinemedi.');
            }
          },
        },
      ]
    );
  };

  const sectorLabel = (value: SectorType) => sectors.find((s) => s.value === value)?.label ?? value;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
      >
        <View style={styles.brandHeader}>
          <View style={styles.brandRow}>
            <Image source={require('../../assets/icon.png')} style={styles.brandLogo} resizeMode="contain" />
            <View>
              <Text style={styles.brandTitle}>SCRUQ Risk</Text>
              <Text style={styles.brandSub}>{name || email}</Text>
            </View>
          </View>
          <Pressable onPress={logout}><Text style={styles.logout}>Çıkış</Text></Pressable>
        </View>

        <Text style={styles.sectionTitle}>Firmalar</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {loading ? (
          <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: spacing.xl }} />
        ) : companies.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Henüz firma eklenmedi</Text>
            <Text style={styles.emptyText}>Değerlendirmeye başlamak için aşağıdan bir firma ekleyin ve sektörünü seçin. Her firmanın verisi kendi içinde ayrı tutulur.</Text>
          </View>
        ) : (
          companies.map((c) => (
            <Pressable key={c.id} style={styles.companyRow} onPress={() => onSelect(c)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.companyName}>{c.name}</Text>
                <Text style={styles.companyDate}>{sectorLabel(c.sector)} · Eklendi: {fmtDate(c.createdAt)}</Text>
              </View>
              <Pressable hitSlop={8} onPress={() => removeCompany(c)}>
                <Text style={styles.deleteLink}>Sil</Text>
              </Pressable>
            </Pressable>
          ))
        )}

        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            placeholder="Yeni firma adı"
            placeholderTextColor={colors.textMuted}
            value={newName}
            onChangeText={setNewName}
          />
          <Text style={styles.sectorPickLabel}>Sektör</Text>
          <View style={styles.sectorChips}>
            {sectors.map((s) => (
              <Pressable key={s.value} style={[styles.sectorChip, newSector === s.value && styles.sectorChipActive]} onPress={() => setNewSector(s.value)}>
                <Text style={[styles.sectorChipText, newSector === s.value && styles.sectorChipTextActive]}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable style={styles.addBtn} onPress={createCompany} disabled={creating || !newName.trim() || !newSector}>
            {creating ? <ActivityIndicator color={colors.bgDark} /> : <Text style={styles.addBtnText}>+ Firma Ekle</Text>}
          </Pressable>
        </View>

        <View style={styles.legalRow}>
          <Pressable onPress={() => onShowLegal('privacy')} hitSlop={8}>
            <Text style={styles.legalLink}>Gizlilik Politikası</Text>
          </Pressable>
          <Text style={styles.legalSep}>·</Text>
          <Pressable onPress={() => onShowLegal('kvkk')} hitSlop={8}>
            <Text style={styles.legalLink}>KVKK Aydınlatma Metni</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  scroll: { padding: spacing.lg },

  brandHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brandLogo: { width: 40, height: 40 },
  brandTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  brandSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  logout: { color: colors.primary, fontSize: 13, fontWeight: '600' },

  sectionTitle: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginBottom: spacing.sm },
  error: { color: colors.danger, fontSize: 13, marginBottom: spacing.md },

  empty: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center', marginBottom: spacing.lg },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm, textAlign: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 19 },

  companyRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg,
    padding: spacing.md, marginBottom: spacing.sm,
  },
  companyName: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  companyDate: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  deleteLink: { color: colors.danger, fontSize: 13, fontWeight: '600', paddingLeft: spacing.md },

  addRow: { marginTop: spacing.md, gap: spacing.sm },
  addInput: {
    backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, color: colors.textPrimary, fontSize: 14,
  },
  sectorPickLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginTop: spacing.xs },
  sectorChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sectorChip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.bgCard },
  sectorChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sectorChipText: { color: colors.textMuted, fontSize: 11.5 },
  sectorChipTextActive: { color: colors.bgDark, fontWeight: '700' },
  addBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  addBtnText: { color: colors.bgDark, fontSize: 14, fontWeight: '700' },

  legalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.xxl },
  legalLink: { color: colors.textMuted, fontSize: 11 },
  legalSep: { color: colors.textMuted, fontSize: 11 },
});
