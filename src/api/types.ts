// Backend'deki lib/risk-engine/types.ts + lib/risk-engine/engine.ts tipleriyle
// bilinçli olarak senkron tutulan kopya. Mobil, ayrı bir build sistemi (Metro)
// kullandığından backend'den doğrudan import edemez — backend'de bu tipler
// değişirse burası da güncellenmeli. Analiz sunucuda hesaplanır (GET/POST
// /api/risk-app/assessment), mobil yalnızca sonucu render eder.

export type RiskGranularity = 'monthly' | 'yearly';

export type SectorType =
  | 'tarim' | 'madencilik' | 'imalat' | 'enerji' | 'insaat_gayrimenkul'
  | 'perakende_eticaret' | 'lojistik' | 'konaklama_turizm' | 'yazilim_teknoloji'
  | 'saglik_medikal' | 'egitim_kurumsal' | 'diger_hizmet';

export interface SectorOption {
  value: SectorType;
  label: string;
}

export type MetricUnit = 'ratio' | 'day' | 'pct' | 'currency' | 'year' | 'multiple';
export type Band = 'guvenli' | 'izleme' | 'kritik';

// Sabit (evrensel) alanlar — TÜM sektörlerde doldurulur. sectorFields ise
// seçili sektöre özel ek girdiler taşır (ör. imalat için "gerceklesenUretim").
export interface FinancialInput {
  donenVarliklar: number;
  kisaVadeliYukumluluk: number;
  uzunVadeliYukumluluk: number;
  toplamAktif: number;
  ozkaynak: number;
  dagitilmamisKar: number;
  fvök: number;
  netSatislar: number;
  netKar: number;
  amortisman: number;
  yillikAnaparaFaizOdemesi: number;
  ortalamaStok: number;
  smm: number;
  ticariAlacaklar: number;
  ticariBorclar: number;
  enBuyuk3MusteriPayi: number;
  sectorFields?: Record<string, number>;
}

export interface MetricResult {
  key: string;
  label: string;
  unit: MetricUnit;
  value: number | null;
  band: Band;
  weight: number;
  bandScore: number;
}

export interface TriggeredRule {
  id: string;
  severity: 'kritik' | 'uyari' | 'firsat';
  message: string;
}

export interface StressResult {
  id: string;
  title: string;
  description: string;
  healthScoreBefore: number;
  healthScoreAfter: number;
  delta: number;
}

export interface RiskAnalysis {
  sector: SectorType;
  sectorLabel: string;
  zScoreModel: string;
  healthScore: number;
  metrics: MetricResult[];
  triggeredRules: TriggeredRule[];
  stressResults: StressResult[];
  note: string;
}

export interface RiskAssessmentPlan {
  id: string;
  companyId: string;
  granularity: RiskGranularity;
  period: string;
  financialInput: FinancialInput;
  createdAt: string;
  updatedAt: string;
}

export interface RiskAssessmentResponse {
  assessment: RiskAssessmentPlan | null;
  analysis: RiskAnalysis | null;
  sector: SectorType | null;
}

export interface AuthResponse {
  token?: string;
  email?: string;
  name?: string | null;
  error?: string;
}

export interface Company {
  id: string;
  name: string;
  sector: SectorType;
  createdAt: string;
}
