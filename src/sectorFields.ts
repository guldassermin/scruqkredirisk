import type { SectorType } from './api/types';

// Backend'deki lib/risk-engine/sectors/*.ts dosyalarının okuduğu sectorFields
// anahtarlarıyla BİREBİR eşleşmeli (her sektör dosyasının başındaki yorumda
// listelidir) — burada sadece formda hangi ek alanların gösterileceği ve
// etiketleri tanımlanır, hesaplama mantığı backend'de kalır.
export interface SectorFieldDef {
  key: string;
  label: string;
  hint?: string;
}

export const SECTOR_FIELDS: Record<SectorType, SectorFieldDef[]> = {
  tarim: [
    { key: 'beklenenRekolte', label: 'Beklenen Rekolte (ton/adet)' },
    { key: 'gerceklesenRekolte', label: 'Gerçekleşen Rekolte (ton/adet)' },
    { key: 'canliVarlikDegeri', label: 'Canlı Varlık Değeri' },
    { key: 'ekimBakimNakitIhtiyaci', label: 'Ekim/Bakım Dönemi Nakit İhtiyacı' },
    { key: 'hasatNakitGirisi', label: 'Hasat Dönemi Nakit Girişi' },
    { key: 'hedgeliSatisGeliri', label: 'Vadeli/Kontratlı Satış Geliri' },
    { key: 'beklenenHasatGeliri', label: 'Beklenen Toplam Hasat Geliri' },
  ],
  madencilik: [
    { key: 'kalanRezerv', label: 'Kalan Kanıtlanmış Rezerv (ton)' },
    { key: 'yillikUretimMiktari', label: 'Yıllık Üretim Miktarı (ton)' },
    { key: 'ortMaliyetTon', label: 'Ortalama Maliyet / Ton' },
    { key: 'piyasaFiyatTon', label: 'Güncel Piyasa Fiyatı / Ton' },
    { key: 'cevreKarsiligi', label: 'Çevre Rehabilitasyon Karşılığı' },
  ],
  imalat: [
    { key: 'gerceklesenUretim', label: 'Gerçekleşen Üretim' },
    { key: 'teorikKapasite', label: 'Teorik Maksimum Kapasite' },
  ],
  enerji: [
    { key: 'llcr', label: 'LLCR (Kredi Ömrü Karşılama Oranı)', hint: 'Hazır değer olarak girilir' },
    { key: 'sozlesmeliGelir', label: 'Sabit Fiyatlı Sözleşmeli Satış Geliri' },
    { key: 'toplamGelir', label: 'Toplam Gelir' },
    { key: 'gerceklesenUretimMWh', label: 'Gerçekleşen Üretim (MWh)' },
    { key: 'teorikMaxUretimMWh', label: 'Teorik Maks. Üretim (MWh)' },
    { key: 'tesvikGeliri', label: 'Devlet Teşvik Geliri' },
  ],
  insaat_gayrimenkul: [
    { key: 'devamEdenProjeMaliyeti', label: 'Devam Eden Proje Maliyeti' },
    { key: 'verilenTeminatMektuplari', label: 'Verilen Teminat Mektupları Toplamı' },
    { key: 'satilmamisBagimsizBolumDegeri', label: 'Satılamamış Bağımsız Bölüm Değeri' },
    { key: 'hakedisTahsilSuresi', label: 'Ortalama Hakediş/Satış Tahsil Süresi (gün)' },
  ],
  perakende_eticaret: [
    { key: 'pazaryeriSatisPayi', label: 'Pazaryeri Satış Payı (0-1)', hint: 'Stres testinde kullanılır, opsiyonel' },
  ],
  lojistik: [
    { key: 'yakitBakimGideri', label: 'Yakıt + Bakım + Lastik Gideri' },
    { key: 'filoKredisiVeKiralamaBorcu', label: 'Araç Kredisi + Finansal Kiralama Borcu' },
    { key: 'dovizVarlik', label: 'Döviz Cinsi Varlıklar' },
    { key: 'dovizYukumluluk', label: 'Döviz Cinsi Yükümlülükler' },
    { key: 'ortAracYasi', label: 'Ortalama Araç Yaşı (yıl)' },
  ],
  konaklama_turizm: [
    { key: 'doluluOrani', label: 'Doluluk Oranı (0-1)' },
    { key: 'revparDegisimi', label: 'RevPAR Değişimi (yıl/yıl, 0-1)' },
    { key: 'oluSezonAylikGider', label: 'Ölü Sezon Aylık Sabit Gider' },
    { key: 'oluSezonAylikNakitGirisi', label: 'Ölü Sezon Aylık Nakit Girişi' },
    { key: 'yuksekSezonSonuNakit', label: 'Yüksek Sezon Sonu Nakit' },
    { key: 'oluSezonAySayisi', label: 'Ölü Sezon Ay Sayısı' },
  ],
  yazilim_teknoloji: [
    { key: 'personelGideri', label: 'Personel Gideri' },
  ],
  saglik_medikal: [
    { key: 'kurumAlacaklari', label: 'SGK/Kurum Alacakları' },
    { key: 'kurumSatislari', label: 'SGK/Kurum Satışları' },
    { key: 'sktRiskliStokDegeri', label: 'Son Kullanma Tarihine <6 Ay Kalan Stok Değeri' },
    { key: 'toplamStokDegeri', label: 'Toplam Stok Değeri' },
    { key: 'enBuyukUrunPayi', label: 'En Büyük Ürün/Ruhsatın Ciro Payı (0-1)' },
  ],
  egitim_kurumsal: [
    { key: 'ertelenmisGelir', label: 'Ertelenmiş Gelir (Peşin Alınan Ücretler)' },
    { key: 'yenilemeOrani', label: 'Yenileme/Devam Oranı (0-1)' },
    { key: 'sabitOperasyonelGider', label: 'Sabit Operasyonel Gider (Kira+Personel)' },
    { key: 'toplamGider', label: 'Toplam Gider' },
    { key: 'kayitliSayi', label: 'Kayıtlı Öğrenci/Müşteri Sayısı' },
    { key: 'kapasite', label: 'Toplam Kapasite' },
  ],
  diger_hizmet: [
    { key: 'kurucuBagimliGelir', label: 'Kurucu/Ortak Doğrudan Yönettiği Proje Geliri' },
    { key: 'personelGideri', label: 'Personel Gideri' },
  ],
};
