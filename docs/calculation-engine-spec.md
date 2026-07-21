# SCRUQ Risk — Evrensel Sektörel Hesaplama Motoru (v2.0)

**Rol:** Chief Enterprise Risk Officer (CRO) & Lead Fintech System Architect
**Kapsam:** Tasarım dili, renk/format standartları, ekran düzeni, veritabanı mimarisi **DEĞİŞMEZ** (mobile-butce ile birebir aynı `.rpt-*`/`rd-*` PDF şablonu, aynı ekran akışı, aynı `KpiTile`/`AlertCard`/`ThresholdBar` bileşenleri). Bu doküman **sadece** arka plandaki hesaplama motorunun 12 sektör grubuna göre nasıl dinamikleştiğini tanımlar.
**Girdi:** Kullanıcı girişte NACE/Sektör Grubu seçer → `SectorType` tüm hesaplamaları (rasyo seti, ağırlık, Z-Score modeli, eşik değerleri, stres senaryoları) parametrize eder.

---

## 0. Ortak Çekirdek Mimari

```ts
type SectorType =
  | 'tarim' | 'madencilik' | 'imalat' | 'enerji' | 'insaat_gayrimenkul'
  | 'perakende_eticaret' | 'lojistik' | 'konaklama_turizm' | 'yazilim_teknoloji'
  | 'saglik_medikal' | 'egitim_kurumsal' | 'diger_hizmet';

interface MetricResult {
  key: string; label: string; value: number | null;
  unit: 'ratio' | 'day' | 'pct' | 'currency' | 'year';
  band: 'guvenli' | 'izleme' | 'kritik';
  weight: number; // 0-1
}

interface SectorConfig {
  sector: SectorType;
  zScoreModel: 'klasik-z-prime' | 'z-prime' | 'z-double-prime' | 'custom';
  activeMetrics: string[];   // hangi rasyolar bu sektörde AKTİF (diğerleri pasife çekilir)
  metrics: MetricDefinition[];
  ruleEngine: RiskRule[];
  stressScenarios: StressScenario[]; // her sektör için 3 adet
}

// Skor: her metrik kendi bandına göre 0-100 puanlanır (kritik≈0-40, izleme≈40-70,
// güvenli≈70-100 aralığında lineer enterpolasyon), sektörün weight'leriyle ağırlıklı ortalama alınır.
function computeHealthScore(metrics: MetricResult[]): number {
  return metrics.reduce((sum, m) => sum + bandScore(m) * m.weight, 0); // Σweight = 1.0
}

function getSectorConfig(sector: SectorType): SectorConfig {
  switch (sector) {
    case 'tarim':               return TARIM_CONFIG;               // §1
    case 'madencilik':          return MADENCILIK_CONFIG;          // §2
    case 'imalat':              return IMALAT_CONFIG;              // §3
    case 'enerji':              return ENERJI_CONFIG;              // §4
    case 'insaat_gayrimenkul':  return INSAAT_CONFIG;              // §5
    case 'perakende_eticaret':  return PERAKENDE_CONFIG;           // §6
    case 'lojistik':            return LOJISTIK_CONFIG;            // §7
    case 'konaklama_turizm':    return KONAKLAMA_CONFIG;           // §8
    case 'yazilim_teknoloji':   return YAZILIM_CONFIG;             // §9
    case 'saglik_medikal':      return SAGLIK_CONFIG;              // §10
    case 'egitim_kurumsal':     return EGITIM_CONFIG;              // §11
    case 'diger_hizmet':        return DIGER_HIZMET_CONFIG;        // §12
  }
}
```

**Çekirdek (evrensel, her sektörde bulunan, ağırlığı/eşiği değişen) kalemler:**
| Kod | Ad | Formül |
|---|---|---|
| `cari_oran` | Cari Oran | Dönen Varlıklar / Kısa Vadeli Yükümlülükler |
| `kaldirac` | Kaldıraç Oranı | Toplam Yabancı Kaynak / Toplam Aktif |
| `dscr` | Borç Servis Karşılama Oranı | (Net Faaliyet Karı + Amortisman) / (Yıl İçi Anapara+Faiz) |
| `net_kar_marji` | Net Kâr Marjı | Net Kâr / Net Satışlar |
| `musteri_yogunlasma` | Müşteri/Alacak Yoğunlaşması | En büyük 3 müşterinin toplam ciro/alacaktaki payı |

Z-Score aile formülleri (X1–X5 tanımları tüm modellerde ortak):
```
X1 = (Dönen Varlık − Kısa Vadeli Yükümlülük) / Toplam Aktif
X2 = Dağıtılmamış Kâr / Toplam Aktif
X3 = FVÖK (EBIT) / Toplam Aktif
X4 = Özkaynak (Defter Değeri) / Toplam Yabancı Kaynak
X5 = Net Satışlar / Toplam Aktif

Z'  (Klasik/Özel Şirket)     = 0.717·X1 + 0.847·X2 + 3.107·X3 + 0.420·X4 + 0.998·X5   | Güvenli>2.90, Kritik<1.23
Z'' (Asset-Light/Hizmet)     = 6.56·X1  + 3.26·X2  + 6.72·X3  + 1.05·X4               | Güvenli>2.60, Kritik<1.10
```
Yüksek sabit kıymetli / proje finansmanlı / mevsimsel sektörlerde (Madencilik, Enerji, İnşaat, Tarım, Turizm) Altman'ın "sürekli, düzgün dağılımlı operasyon" varsayımı bozulduğundan **custom ağırlıklı skor** kullanılır (aşağıda her biri ayrı tanımlı).

---

## 1. TARIM, ORMANCILIK VE HAYVANCILIK

**Model:** Custom — **Rekolte-Ağırlıklı Tarımsal Risk Skoru** (Altman kullanılmaz: mevsimsel/tek seferlik hasat geliri ve canlı varlık muhasebesi Z-Score'un sürekli-operasyon varsayımını geçersiz kılar).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Rekolte Sapma Oranı | (Gerçekleşen Rekolte − Beklenen Rekolte)/Beklenen | >−%5 | −%5 – −%20 | <−%20 | %25 |
| Canlı Varlık/Toplam Aktif | Canlı Varlık (Hayvan/Bitki) Değeri / Toplam Aktif | <%40 | %40–60 | >%60 | %15 |
| Mevsimsel Nakit Açığı Oranı | Ekim/Bakım Dönemi Nakit İhtiyacı / Hasat Dönemi Nakit Girişi | <%50 | %50–80 | >%80 | %20 |
| Fiyat Riski Hedge Oranı | Vadeli/Kontratlı Satış Geliri / Toplam Beklenen Hasat Geliri | >%60 | %30–60 | <%30 | %15 |
| Kaldıraç | (çekirdek, tarımda tolerans yüksek) | <%55 | %55–75 | >%75 | %15 |
| DSCR | (çekirdek, hasat dönemine göre yıllıklandırılmış) | >1.10 | 0.9–1.10 | <0.9 | %10 |

**Risk Kuralları:**
```
IF Rekolte Sapma < −%20 VE Hedge Oranı < %30       → KRİTİK: "Rekolte kaybı korumasız — borç yeniden yapılandırması değerlendirilmeli"
ELIF Mevsimsel Nakit Açığı > %80                    → UYARI: "Ekim dönemi finansman ihtiyacı yüksek, mevsimsel kredi hattı gerekli"
ELIF Canlı Varlık/Aktif > %60 VE Kaldıraç > %75      → UYARI: "Biyolojik varlık teminat kalitesi düşük (hastalık/telef riski), teminat çeşitlendirilmeli"
ELIF Rekolte Sapma > %10 VE Hedge Oranı > %60        → FIRSAT: "Rekolte hedefi üstünde + fiyat riski korumalı, limit artışına uygun"
ELSE                                                  → GÜVENLİ
```

**Stres Testleri:**
1. **Rekolte Düşüş Simülasyonu (−%30 verim, kuraklık/don):** Hasat Geliri' = Hasat Geliri×0.70 → DSCR' ve Mevsimsel Nakit Açığı Oranı' birlikte kötüleşir; hedge kapsamı dışındaki kısım tam kayıp yazılır.
2. **Emtia Fiyat Şoku (−%25 satış fiyatı):** Hedge edilmemiş kısmın geliri' = (1−HedgeOranı)×Rekolte×Fiyat×0.75; toplam gelir daralması Net Kâr Marjı'na yansır.
3. **Girdi Maliyeti Şoku (Gübre/Yem +%40):** Operasyonel Gider' = Gider×1.40 → Mevsimsel Nakit Açığı Oranı' büyür, ek işletme sermayesi ihtiyacı = ΔGider.

---

## 2. MADENCİLİK VE TAŞ OCAKÇILIĞI

**Model:** Custom — **Rezerv/Emtia Ağırlıklı Risk Skoru** (Altman kullanılmaz: aşırı yüksek duran varlık yoğunluğu X1/X5'i anlamsızlaştırır).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Rezerv Ömrü | Kalan Kanıtlanmış Rezerv / Yıllık Üretim Miktarı | >15 yıl | 7–15 yıl | <7 yıl | %20 |
| Emtia Fiyat Kırılganlığı | Ortalama Maliyet/Ton ÷ Güncel Piyasa Fiyatı/Ton | <0.70 | 0.70–0.90 | >0.90 | %25 |
| Duran Varlık Yoğunluğu | Maddi Duran Varlık / Toplam Aktif | <%70 | %70–85 | >%85 | %10 |
| Rehabilitasyon Yükümlülük Oranı | Çevre Rehabilitasyon Karşılığı / Özkaynak | <%15 | %15–30 | >%30 | %15 |
| Kaldıraç | (çekirdek, uzun vadeli yatırım toleransı) | <%55 | %55–70 | >%70 | %15 |
| DSCR | (çekirdek) | >1.20 | 1.0–1.20 | <1.0 | %15 |

**Risk Kuralları:**
```
IF Emtia Fiyat Kırılganlığı > 0.90 VE Rezerv Ömrü < 7   → KRİTİK: "Maliyet-fiyat marjı sıfırlanmış + rezerv tükeniyor, saha ekonomik ömrünü tamamlıyor"
ELIF Rehabilitasyon Yükümlülük Oranı > %30               → UYARI: "Çevre yükümlülüğü özkaynağı tehdit ediyor, karşılık yeterliliği denetlenmeli"
ELIF Emtia fiyatı(piyasa) 6 ayda >%20 düştü               → UYARI: "Sektörel fiyat şoku — portföy geneli gözden geçirilmeli"
ELIF Emtia Fiyat Kırılganlığı < 0.60 VE Rezerv Ömrü > 15  → FIRSAT: "Düşük maliyet yapısı + uzun rezerv ömrü, genişleme finansmanına uygun"
ELSE                                                        → GÜVENLİ
```

**Stres Testleri:**
1. **Emtia Fiyat Çöküşü (−%30 piyasa fiyatı):** Emtia Fiyat Kırılganlığı' = Maliyet/(Fiyat×0.70) → çoğu vakada 1'i aşar (zarar bölgesi), DSCR' negatife yakınsar.
2. **Rezerv Revizyonu (jeolojik revizyon, −%25 kanıtlanmış rezerv):** Rezerv Ömrü' = Rezerv×0.75/ÜretimHızı → uzun vadeli borç yapısı rezerv ömrünü aşarsa borç yeniden yapılandırma tetiklenir.
3. **Enerji/Yakıt Maliyeti Şoku (+%35, madencilik enerji-yoğun):** Üretim Maliyeti/Ton' artışı → Emtia Fiyat Kırılganlığı' bozulur.

---

## 3. İMALAT / SANAYİ

**Model:** **Klasik Altman Z'-Score** (özel şirket, defter değeri özkaynak).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Z'-Score | (§0 formülü) | >2.90 | 1.23–2.90 | <1.23 | %30 |
| DIO (Stok Gün Sayısı) | (Ort. Stok/SMM)×365 | <60 gün | 60–100 gün | >100 gün | %15 |
| Duran Varlık/Borç Dengesi | Maddi Duran Varlık / Toplam Yabancı Kaynak | >0.80 | 0.50–0.80 | <0.50 | %15 |
| Kapasite Kullanım Oranı | Gerçekleşen Üretim / Teorik Kapasite | >%75 | %50–75 | <%50 | %10 |
| Cari Oran | (çekirdek) | >1.5 | 1.0–1.5 | <1.0 | %15 |
| DSCR | (çekirdek) | >1.25 | 1.0–1.25 | <1.0 | %15 |

**Risk Kuralları:**
```
IF Z' < 1.23 VE DIO > 100                                  → KRİTİK: "Stokta tıkanma + iflas bölgesi — limit dondurulmalı, teminat tazyiki gerekli"
ELIF DIO artışı(ay/ay) > %20 VE Kapasite Kullanım < %50     → UYARI: "Talep daralması + stok birikimi; satış tahmini revize edilmeli"
ELIF Duran Varlık/Borç < 0.50 VE Kaldıraç > %65             → UYARI: "Yatırım borçla finanse ediliyor, teminat kalitesi zayıflıyor"
ELIF Z' > 2.90 VE Kapasite Kullanım > %85                   → FIRSAT: "Kapasite doygun, limit artışı için uygun profil"
ELSE                                                          → GÜVENLİ
```

**Stres Testleri:**
1. **Hammadde Fiyat Şoku (+%25 SMM):** FVÖK' = FVÖK − SMM×0.25 → Z' yeniden hesaplanır, marj daralması Net Kâr Marjı'na yansır.
2. **Talep Daralması (Satış −%20):** Sabit giderler sabit kalır (operasyonel kaldıraç) → FVÖK orantısızca düşer, DSCR' = (FVÖK'+Amortisman)/BorçServisi.
3. **Faiz Şoku (+500bp):** DSCR' = (FVÖK+Amortisman)/(Anapara+Faiz×1.05).

---

## 4. ENERJİ VE DİJİTAL ALTYAPI

**Model:** Custom — **Proje Finansmanı Ağırlıklı DSCR Modeli** (Altman kullanılmaz: proje-finansmanlı, uzun-tenörlü, sözleşmeli-gelir yapısı DSCR/LLCR mantığıyla değerlendirilir).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| DSCR | (çekirdek, burada ana metrik) | >1.30 | 1.05–1.30 | <1.05 | %25 |
| LLCR (Kredi Ömrü Karşılama Oranı) | NPV(Kalan Vade Serbest Nakit Akışı) / Kalan Kredi Anapara Bakiyesi | >1.40 | 1.15–1.40 | <1.15 | %20 |
| PPA/Sözleşmeli Gelir Oranı | Sabit Fiyatlı Sözleşmeli Satış / Toplam Gelir | >%70 | %40–70 | <%40 | %20 |
| Kapasite Faktörü | Gerçekleşen Üretim (MWh) / Teorik Maks. Üretim | >%40 | %25–40 | <%25 | %15 |
| Kaldıraç | (çekirdek, proje finansmanında tolerans çok yüksek) | <%75 | %75–85 | >%85 | %10 |
| Sübvansiyon Bağımlılığı | Devlet Teşvik Geliri / Toplam Gelir | <%20 | %20–40 | >%40 | %10 |

**Risk Kuralları:**
```
IF LLCR < 1.15 VE PPA Oranı < %40                    → KRİTİK: "Sözleşmesiz gelire maruziyet + zayıf kredi ömrü karşılama — refinansman riski yüksek"
ELIF Kapasite Faktörü 3 çeyrek üst üste bütçenin altında → UYARI: "Teknik/operasyonel verim sorunu, üretim tahminleri revize edilmeli"
ELIF Sübvansiyon Bağımlılığı > %40                     → UYARI: "Politika/teşvik değişikliği riski yüksek yoğunlaşma"
ELIF DSCR > 1.30 VE PPA Oranı > %70                    → FIRSAT: "Nakit akışı sözleşmeyle güvenceli, yeni proje finansmanına uygun"
ELSE                                                     → GÜVENLİ
```

**Stres Testleri:**
1. **Piyasa Fiyat Şoku (Sözleşmesiz kısımda −%30 elektrik fiyatı):** Gelir' = Gelir − (1−PPA Oranı)×Gelir×0.30 → DSCR' düşer.
2. **Kapasite Faktörü Şoku (Rüzgar/Güneş −%20, hidrolojik/meteorolojik risk):** Üretim' = Üretim×0.80 → LLCR' ve DSCR' birlikte kötüleşir.
3. **Faiz Şoku (+300bp, uzun vadeli proje kredisi):** LLCR' = NPV(Nakit Akışları, yeni_iskonto_oranı) / Kalan Anapara — iskonto oranı artışı NPV'yi düşürür.

---

## 5. İNŞAAT VE GAYRİMENKUL TAAHHÜT

**Model:** Custom — **İnşaat/Gayrimenkul Ağırlıklandırılmış Risk Skoru** (Altman kullanılmaz — proje bazlı, bilanço-dışı taahhüt ağırlıklı yapı).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Proje Bazlı Borçluluk | Devam Eden Proje Maliyeti / Toplam Aktif | <%40 | %40–60 | >%60 | %18 |
| Teminat Mektubu Riski | Verilen Teminat Mektupları Toplamı / Özkaynak | <0.75x | 0.75–1.5x | >1.5x | %18 |
| Satılamamış Stok Oranı (Gayrimenkul) | Tamamlanmış/Satılmamış Bağımsız Bölüm Değeri / Toplam Aktif | <%15 | %15–30 | >%30 | %14 |
| Kaldıraç | (çekirdek, inşaatta tolerans yüksek) | <%60 | %60–75 | >%75 | %18 |
| Hakediş/Alacak Tahsilat Gecikmesi | Ort. Hakediş veya Satış Tahsil Süresi (gün) | <90 gün | 90–150 gün | >150 gün | %14 |
| DSCR | (çekirdek) | >1.15 | 1.0–1.15 | <1.0 | %18 |

**Risk Kuralları:**
```
IF Teminat Mektubu Riski > 1.5x VE Kaldıraç > %75            → KRİTİK: "Bilanço-dışı taahhüt yükü özkaynağı aşıyor — yeni TM limiti kapatılmalı"
ELIF Satılamamış Stok Oranı > %30 VE Hakediş Gecikmesi > 150  → KRİTİK: "Stokta ve tahsilatta çifte tıkanma — nakit krizi eşiğinde"
ELIF Hakediş Gecikmesi artışı(çeyrek/çeyrek) > %30             → UYARI: "İdare/işveren tahsilatlarında yapısal yavaşlama"
ELIF Teminat Mektubu Riski < 0.75x VE DSCR > 1.15              → FIRSAT: "Taahhüt kapasitesi müsait, yeni ihaleye uygun profil"
ELSE                                                             → GÜVENLİ
```

**Stres Testleri:**
1. **Girdi Maliyeti Şoku (Çelik/Beton +%30):** Proje Maliyeti' = ProjeMaliyeti×1.30 (sabit fiyatlı sözleşmede marj erir).
2. **Satış/Hakediş Ödeme Gecikmesi (+90 gün):** Ek finansman ihtiyacı = GünlükOperasyonelGider×90; DSCR' düşer.
3. **Teminat Mektubu Nakde Dönüşü (%20 ihtimal):** Nakit' = Nakit − TM Toplamı×0.20 → Cari Oran' ve Kaldıraç' birlikte bozulur.

---

## 6. TOPTAN VE PERAKENDE TİCARET / E-TİCARET

**Model:** **Altman Z'-Score** (düşük duran varlık, hızlı nakit dönüşümlü yapı).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| CCC (Nakit Dönüşüm Süresi) | DIO + DSO − DPO | <30 gün | 30–60 gün | >60 gün | %25 |
| Stok Devir Hızı | SMM / Ortalama Stok | >8x/yıl | 4–8x | <4x | %15 |
| Z'-Score | (§0 formülü) | >2.90 | 1.23–2.90 | <1.23 | %20 |
| KVY/Toplam Aktif | Kısa Vadeli Yükümlülük / Toplam Aktif | <%40 | %40–60 | >%60 | %15 |
| Cari Oran | (çekirdek) | >1.3 | 1.0–1.3 | <1.0 | %15 |
| Net Kâr Marjı | (çekirdek, perakendede düşük marj normal) | >%5 | %2–5 | <%2 | %10 |

**Risk Kuralları:**
```
IF CCC > 60 VE Stok Devir Hızı < 4x            → KRİTİK: "Nakit stokta kilitli — likidite krizi riski, acil stok eritme"
ELIF DPO düşüşü(ay/ay) > %30                    → UYARI: "Tedarikçi ödeme vadesi daralıyor, tedarikçi güveni sorgulanmalı"
ELIF CCC < 0 (tedarikçi finansmanlı büyüme)      → FIRSAT: "Sağlıklı işletme sermayesi döngüsü, büyüme kapasitesi güçlü"
ELIF KVY/Aktif > %60 VE Cari Oran < 1.0          → KRİTİK: "Kısa vadeli borç aktifi aşıyor, yeniden yapılandırma önerilir"
ELSE                                              → GÜVENLİ
```

**Stres Testleri:**
1. **Sezon Sonu Stok Elde Kalma (+%40 stok):** Elde kalan stoğun %30'u iskontoyla likide edilirse Net Kâr Marjı' = Marj − (StokDeğeri×0.30×İskonto)/Satışlar.
2. **Platform Komisyon Artışı (+5 puan):** Net Kâr Marjı' = Marj − 0.05×PazaryeriSatışPayı.
3. **Tedarik Zinciri Kesintisi (Tedarik Süresi ×2):** DIO' = DIO×2 → ek işletme sermayesi ihtiyacı = ΔDIO×GünlükSMM.

---

## 7. LOJİSTİK, ULAŞTIRMA VE DEPOLAMA

**Model:** Custom — **Ulaştırma Sektörüne Özel Risk Modeli** (Altman kullanılmaz: hızlı amortisman + yüksek finansal kiralama kaldıracı).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Yakıt+Bakım Gideri/Ciro | (Yakıt+Bakım+Lastik) / Net Satışlar | <%35 | %35–50 | >%50 | %22 |
| Filo Borçluluğu | (Araç Kredisi+Fin. Kiralama) / Toplam Aktif | <%45 | %45–65 | >%65 | %18 |
| Döviz Açık Pozisyon | (Döviz Varlık−Döviz Yükümlülük)/Özkaynak | >−%10 | −%10 – −%30 | <−%30 | %18 |
| Filo Yaşı | Ortalama Araç Yaşı (yıl) | <5 yıl | 5–8 yıl | >8 yıl | %12 |
| Depo/Kapasite Doluluk Oranı | Kullanılan Depo/Filo Kapasitesi / Toplam Kapasite | %60–85 optimal | <%60 veya >%85 | <%40 veya >%95 | %10 |
| Cari Oran + DSCR | (çekirdek, ikisi birlikte) | >1.2 / >1.15 | 0.9–1.2 / 1.0–1.15 | <0.9 / <1.0 | %20 |

**Risk Kuralları:**
```
IF Döviz Açık Pozisyon < −%30 VE Filo Borçluluğu > %65   → KRİTİK: "Kur şoku + yüksek filo kaldıracı — döviz borcu hedge edilmeli"
ELIF Yakıt+Bakım/Ciro artışı(ay/ay) > %15                  → UYARI: "Akaryakıt fiyat geçişi yapılamıyor, navlun revizyonu gerekli"
ELIF Filo Yaşı > 8 VE Filo Borçluluğu < %45                → UYARI: "Yenileme yatırımı gecikiyor, rekabet/bakım maliyeti riski"
ELIF Döviz Açık Pozisyon > −%10 VE DSCR > 1.15              → FIRSAT: "Kur riski dengeli, filo genişletmeye uygun profil"
ELSE                                                          → GÜVENLİ
```

**Stres Testleri:**
1. **Akaryakıt Fiyat Şoku (+%30):** Net Kâr Marjı' = Marj − (ΔYakıtGideri/Satışlar).
2. **Kur Şoku (USD/EUR +%25):** Döviz Yükümlülük'(TL) = ×1.25 → kur farkı zararı Net Kâr'dan direkt düşer.
3. **Filo Finansman Faiz Şoku (+400bp):** DSCR' = (FVÖK+Amortisman)/(Anapara+Faiz').

---

## 8. KONAKLAMA VE YİYECEK HİZMETLERİ / TURİZM

**Model:** Custom — **Sezonsallık Ağırlıklı Nakit Yakma Modeli** (Altman kullanılmaz: aşırı mevsimsel gelir dağılımı yıllık ortalama rasyoları anlamsızlaştırır).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Doluluk Oranı | Satılan Oda/Masa-Gece / Mevcut Kapasite | >%65 | %45–65 | <%45 | %20 |
| RevPAR Trendi | Ort. Fiyat × Doluluk Oranı (yıl/yıl değişim) | >%0 | −%15 – %0 | <−%15 | %15 |
| Ölü Sezon Nakit Yakma Hızı | Ölü Sezon Aylık Sabit Gider / Ort. Aylık Nakit Girişi (ölü sezon) | <1.0x | 1.0–1.8x | >1.8x | %20 |
| Sezonsal Nakit Tamponu | Yüksek Sezon Sonu Nakit / (Ölü Sezon Gider×Ay Sayısı) | >1.2x | 0.8–1.2x | <0.8x | %20 |
| Kaldıraç | (çekirdek, sermaye yoğun yatırım toleransı orta-yüksek) | <%60 | %60–75 | >%75 | %13 |
| DSCR | (çekirdek, yıllıklandırılmış) | >1.15 | 1.0–1.15 | <1.0 | %12 |

**Risk Kuralları:**
```
IF Sezonsal Nakit Tamponu < 0.8x VE Ölü Sezon Yakma Hızı > 1.8x   → KRİTİK: "Ölü sezonu atlatacak nakit yok — mevsimsel köprü kredisi acil"
ELIF RevPAR Trendi < −%15                                          → UYARI: "Fiyat/doluluk erozyonu, rekabet/pazarlama gözden geçirilmeli"
ELIF Doluluk Oranı 2 yıl üst üste düşüyor                           → UYARI: "Yapısal talep kaybı riski, ürün/segment revizyonu gerekli"
ELIF Sezonsal Nakit Tamponu > 1.2x VE RevPAR Trendi > %0            → FIRSAT: "Güçlü sezonsal nakit yönetimi, genişleme finansmanına uygun"
ELSE                                                                  → GÜVENLİ
```

**Stres Testleri:**
1. **Ölü Sezon Uzaması (+2 ay, ör. deprem/pandemi/jeopolitik):** Nakit Yakma Süresi' = OrijinalSüre+2 ay → Sezonsal Nakit Tamponu' = Tampon×(OrijinalAy/YeniAy); tampon negatif nakit açığına dönüşebilir.
2. **Doluluk Şoku (−%30, talep krizi):** Gelir' = Gelir×0.70, sabit giderler sabit → DSCR' sert düşer.
3. **Döviz Bazlı Maliyet Şoku (ithal gıda/malzeme +%25, TL bazlı fiyatlama sabit):** Net Kâr Marjı' = Marj − (İthalGirdiPayı×0.25).

---

## 9. BİLGİ VE İLETİŞİM / YAZILIM / TEKNOLOJİ

**Model:** **Altman Z''-Score** (asset-light, stok rasyoları **pasif**).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Personel Gideri/Ciro | Personel Maliyeti / Net Satışlar | <%45 | %45–65 | >%65 | %20 |
| Müşteri Yoğunlaşması | (çekirdek) | <%20 | %20–35 | >%35 | %20 |
| DSO (Tahsilat Süresi) | (Ticari Alacak/Net Satışlar)×365 | <45 gün | 45–75 gün | >75 gün | %20 |
| Z''-Score | (§0 formülü) | >2.60 | 1.10–2.60 | <1.10 | %20 |
| Net Kâr Marjı | (çekirdek, yüksek marj beklenir) | >%15 | %5–15 | <%5 | %10 |
| Cari Oran | (çekirdek) | >1.2 | 0.9–1.2 | <0.9 | %10 |

**Risk Kuralları:**
```
IF Müşteri Yoğunlaşması > %35 VE DSO > 75    → KRİTİK: "Tek müşteriye bağımlılık + tahsilat gecikmesi — nakit akış şoku riski yüksek"
ELIF Personel Gideri/Ciro artışı(çeyrek/çeyrek)>%10 VE Marj sabit  → UYARI: "Ekip büyümesi ciroya yansımıyor"
ELIF DSO 3 ay üst üste iyileşiyor              → FIRSAT: "Tahsilat disiplini güçleniyor"
ELIF Z'' < 1.10                                 → KRİTİK: "Finansal yapı iflas bölgesinde"
ELSE                                             → GÜVENLİ
```

**Stres Testleri:**
1. **En Büyük Müşteri Kaybı:** Net Satışlar' = Satış×(1−MüşteriYoğunlaşmaPayı) → Personel Gideri/Ciro' sıçrar.
2. **Personel Maliyeti Şoku (+%20):** FVÖK' = FVÖK − ΔPersonelGideri.
3. **Tahsilat Gecikmesi Şoku (DSO×1.5):** Ek işletme sermayesi ihtiyacı = (DSO'−DSO)×GünlükCiro.

---

## 10. SAĞLIK, İLAÇ VE MEDİKAL

**Model:** Custom — **Kurum Tahsilat Riski Ağırlıklı Model** (SGK/kurum vade yapısı baskın faktör; Z'-Score tamamlayıcı gösterge olarak düşük ağırlıkla kalır).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| SGK/Kurum Tahsilat Süresi | (Kurum Alacakları/Kurum Satışları)×365 | <120 gün | 120–180 gün | >180 gün | %25 |
| Son Kullanma Tarihi Riski | <6 Ay Kalan Stok Değeri / Toplam Stok Değeri | <%10 | %10–25 | >%25 | %15 |
| Kurum/Özel Gelir Karışımı | Kurum (SGK) Geliri / Toplam Gelir | %40–70 optimal | <%40 veya >%85 | >%85 | %10 |
| Ürün/Ruhsat Yoğunlaşması | En büyük ürün/ruhsatın toplam cirodaki payı | <%25 | %25–45 | >%45 | %15 |
| Cari Oran | (çekirdek, uzun tahsilat için eşik gevşetilmiş) | >1.4 | 1.1–1.4 | <1.1 | %15 |
| DSCR | (çekirdek) | >1.15 | 1.0–1.15 | <1.0 | %20 |

**Risk Kuralları:**
```
IF SGK Tahsilat Süresi > 180 VE Cari Oran < 1.1        → KRİTİK: "Kurum tahsilatı finansman kapasitesini aşıyor — köprü finansman gerekli"
ELIF Son Kullanma Tarihi Riski > %25                     → UYARI: "Stok değer kaybı riski, satış/imha planı gözden geçirilmeli"
ELIF Ürün/Ruhsat Yoğunlaşması > %45                       → UYARI: "Tek ürüne bağımlı gelir yapısı, portföy çeşitlendirme önerilir"
ELIF SGK Tahsilat Süresi < 120 VE DSCR > 1.15             → FIRSAT: "Tahsilat riski düşük, düzenli nakit akışı — limit artışına uygun"
ELSE                                                        → GÜVENLİ
```

**Stres Testleri:**
1. **SGK Ödeme Takvimi Kayması (+60 gün):** Ek finansman ihtiyacı = GünlükKurumSatışı×60; Cari Oran' düşer.
2. **Ruhsat/Ürün Geri Çekme Riski (en büyük üründe satış durması):** Net Satışlar' = Satış×(1−ÜrünYoğunlaşmaPayı) → DSCR' sert düşer.
3. **Stok İmha Şoku (SKT riski gerçekleşir, stoğun %25'i imha):** Net Kâr' = Net Kâr − StokDeğeri×0.25 (tek seferlik gider).

---

## 11. EĞİTİM VE KURUMSAL HİZMETLER

**Model:** Custom — **Ön Ödemeli Gelir + Yenileme Riski Modeli**.

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Ön Ödemeli Gelir Oranı | Ertelenmiş Gelir (Peşin Ücret) / Toplam Aktif | %20–45 optimal | <%20 veya %45–60 | >%60 (aşırı bağımlılık) veya <%10 | %20 |
| Yenileme/Devam Oranı | Yenilenen Öğrenci-Müşteri / Önceki Dönem Toplam | >%80 | %60–80 | <%60 | %25 |
| Sabit Operasyonel Gider Oranı | Sabit Giderler (Kira+Personel) / Toplam Gider | <%65 | %65–80 | >%80 | %15 |
| Doluluk/Kapasite Oranı | Kayıtlı Sayı / Kapasite | >%75 | %55–75 | <%55 | %15 |
| Net Kâr Marjı | (çekirdek) | >%10 | %3–10 | <%3 | %13 |
| Cari Oran | (çekirdek) | >1.2 | 0.9–1.2 | <0.9 | %12 |

**Risk Kuralları:**
```
IF Yenileme Oranı < %60 VE Doluluk < %55           → KRİTİK: "Yapısal talep kaybı — gelir modeli sürdürülemez seviyede"
ELIF Sabit Operasyonel Gider Oranı > %80             → UYARI: "Esneklik çok düşük, talep şokunda zarar hızla büyür"
ELIF Ön Ödemeli Gelir Oranı > %60                     → UYARI: "Gelecek dönem yükümlülüğü aktifi aşıyor, teslim/hizmet riski izlenmeli"
ELIF Yenileme Oranı > %80 VE Doluluk > %75            → FIRSAT: "Güçlü müşteri bağlılığı ve doluluk, genişleme finansmanına uygun"
ELSE                                                    → GÜVENLİ
```

**Stres Testleri:**
1. **Yenileme Oranı Şoku (−%20 puan, ör. rakip giriş/ekonomik daralma):** Gelir' = Gelir×(YenilemeOranı−0.20)/YenilemeOranı → Net Kâr Marjı' sert düşer (sabit gider tabanı sabit).
2. **Doluluk Şoku (−%25):** Gelir' = Gelir×0.75, Sabit Operasyonel Gider Oranı' otomatik yükselir (payda küçülür).
3. **Peşin Ödeme İadesi Şoku (kayıtların %15'i iptal+iade talep eder):** Nakit' = Nakit − ErtelenmişGelir×0.15 → Cari Oran' anlık düşer.

---

## 12. FİNANS VE SİGORTA DIŞI DİĞER HİZMET SEKTÖRLERİ (Danışmanlık, Reklam, Medya vb.)

**Model:** **Altman Z''-Score** (asset-light, §9 ile aynı aile — farklı ağırlık/metrik seti).

| Metrik | Formül | Güvenli | İzleme | Kritik | Ağırlık |
|---|---|---|---|---|---|
| Proje/Kampanya Yoğunlaşması | En büyük 3 proje/kampanyanın toplam cirodaki payı | <%30 | %30–50 | >%50 | %22 |
| Anahtar Kişi Bağımlılığı | Kurucu/Ortak Doğrudan Yönettiği Proje Geliri / Toplam Gelir | <%30 | %30–55 | >%55 | %15 |
| DSO (Tahsilat Süresi) | (Ticari Alacak/Net Satışlar)×365 | <45 gün | 45–75 gün | >75 gün | %18 |
| Personel Gideri/Ciro | Personel Maliyeti / Net Satışlar | <%50 | %50–70 | >%70 | %15 |
| Z''-Score | (§0 formülü) | >2.60 | 1.10–2.60 | <1.10 | %18 |
| Net Kâr Marjı | (çekirdek) | >%10 | %3–10 | <%3 | %12 |

**Risk Kuralları:**
```
IF Proje Yoğunlaşması > %50 VE Anahtar Kişi Bağımlılığı > %55   → KRİTİK: "Çift yoğunlaşma riski (müşteri+kişi) — süreklilik planı zorunlu"
ELIF DSO > 75 VE Personel Gideri/Ciro > %70                       → UYARI: "Tahsilat yavaşlarken sabit personel yükü nakit sıkıştırıyor"
ELIF Proje Yoğunlaşması < %30 VE Z'' > 2.60                        → FIRSAT: "Dağılmış müşteri portföyü + sağlam finansal yapı"
ELIF Z'' < 1.10                                                     → KRİTİK: "Finansal yapı iflas bölgesinde"
ELSE                                                                  → GÜVENLİ
```

**Stres Testleri:**
1. **En Büyük 3 Projenin Kaybı:** Net Satışlar' = Satış×(1−ProjeYoğunlaşmaPayı) → sabit personel gideri aynı kalır, Net Kâr Marjı' negatife dönebilir.
2. **Anahtar Kişi Kaybı (kurucu ortak ayrılığı):** İlgili projelerin %70'inin kaybedildiği varsayılır → Net Satışlar' = Satış×(1−0.7×AnahtarKişiPayı).
3. **Tahsilat Gecikmesi Şoku (DSO×1.6):** Ek işletme sermayesi ihtiyacı = (DSO'−DSO)×GünlükCiro; Cari Oran' düşer.

---

## Sektörel Parametre Özet Matrisi (Hızlı Referans)

| # | Sektör | Z-Score Modeli | Ana Ayırt Edici Metrik | Stok Rasyoları |
|---|---|---|---|---|
| 1 | Tarım/Ormancılık/Hayvancılık | Custom (Rekolte) | Rekolte Sapma, Mevsimsel Nakit Açığı | Pasif (Canlı Varlık aktif) |
| 2 | Madencilik/Taş Ocakçılığı | Custom (Rezerv/Emtia) | Rezerv Ömrü, Emtia Fiyat Kırılganlığı | Pasif |
| 3 | İmalat/Sanayi | Klasik Z' | DIO, Kapasite Kullanımı | **Aktif** |
| 4 | Enerji ve Dijital Altyapı | Custom (DSCR/LLCR) | LLCR, PPA Oranı, Kapasite Faktörü | Pasif |
| 5 | İnşaat ve Gayrimenkul Taahhüt | Custom (Proje/TM) | Teminat Mektubu Riski, Satılamamış Stok | Kısmi (gayrimenkul stoku aktif) |
| 6 | Toptan/Perakende/E-Ticaret | Z'-Score | CCC, Stok Devir Hızı | **Aktif** |
| 7 | Lojistik/Ulaştırma/Depolama | Custom (Filo) | Yakıt/Bakım Oranı, Filo Borçluluğu | Pasif (Filo Yaşı aktif) |
| 8 | Konaklama/Yiyecek/Turizm | Custom (Sezonsal) | Doluluk, Sezonsal Nakit Tamponu | Pasif |
| 9 | Bilgi/İletişim/Yazılım | Z''-Score | DSO, Müşteri Yoğunlaşması | **Pasif** |
| 10 | Sağlık/İlaç/Medikal | Custom (Kurum Tahsilat) | SGK Tahsilat Süresi, SKT Riski | Aktif (SKT riski özel) |
| 11 | Eğitim/Kurumsal Hizmetler | Custom (Ön Ödeme) | Yenileme Oranı, Ön Ödemeli Gelir | Pasif |
| 12 | Diğer Hizmet (Danışmanlık/Reklam/Medya) | Z''-Score | Proje Yoğunlaşması, Anahtar Kişi Riski | Pasif |

---

## Sonraki Adım
Bu doküman onaylandıktan sonra: (1) `mobile-risk/src` içinde `FinancialInput`/`SectorConfig` tiplerini ve 12 sektör config objesini kodla, (2) giriş/firma ekranına NACE/Sektör seçimini ekle (tasarım aynı kalır — sadece bir seçim alanı eklenir), (3) yeni backend hesaplama route'larını (`app/api/risk-app/*`, Bütçe'nin `app/api/butce-app/*` deseniyle birebir aynı yapıda) kur, (4) PDF rapor şablonuna (`.rpt-*`) sektör adı/skoru başlığa yansıt — düzen değişmez, sadece veri kaynağı değişir.
