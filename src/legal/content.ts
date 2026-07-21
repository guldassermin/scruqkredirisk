// SCRUQ Risk — KVKK Aydınlatma Metni ve Gizlilik Politikası. Uygulamanın
// gerçekte topladığı verilerle (bkz. lib/repositories/appRiskAccounts.repository.ts,
// appRiskCompanies.repository.ts, appRiskAssessment.repository.ts) birebir
// tutarlı tutulur: e-posta + şifre (hash) + opsiyonel ad, firma adları +
// sektör seçimi, finansal tablo girdileri. Üçüncü taraf reklam/analiz
// SDK'sı, konum takibi veya bildirim izlemesi YOKTUR — metin bunu iddia
// etmiyor çünkü kod böyle bir şey yapmıyor.

export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDoc {
  title: string;
  updatedAt: string;
  sections: LegalSection[];
}

export const KVKK_TEXT: LegalDoc = {
  title: 'KVKK Aydınlatma Metni',
  updatedAt: '20 Temmuz 2026',
  sections: [
    {
      heading: '1. Veri Sorumlusu',
      body: 'SCRUQ Risk uygulaması kapsamında işlenen kişisel verileriniz bakımından veri sorumlusu SCRUQ\'dur. 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, kişisel verileriniz aşağıda açıklanan kapsamda işlenmektedir.',
    },
    {
      heading: '2. İşlenen Kişisel Veriler',
      body: 'Uygulamaya kayıt olurken e-posta adresiniz, şifreniz (geri döndürülemez biçimde şifrelenmiş/hash\'lenmiş olarak saklanır) ve varsa ad soyad bilginiz işlenir. Uygulama içinde oluşturduğunuz firma adları, seçtiğiniz sektör bilgisi ve girdiğiniz finansal tablo verileri (bilanço/gelir tablosu kalemleri, seçtiğiniz sektöre özel ek göstergeler) de hesabınızla ilişkilendirilerek saklanır. Kimlik numarası, banka/kart bilgisi veya konum verisi TOPLANMAZ.',
    },
    {
      heading: '3. Kişisel Verilerin İşlenme Amacı',
      body: 'Kişisel verileriniz; hesabınızın oluşturulması ve kimlik doğrulaması, kredi risk değerlendirme hizmetinin (sektörünüze özel rasyo/Z-Score hesaplaması, kural motoru uyarıları, stres testi simülasyonları) sunulması, talebiniz üzerine PDF rapor oluşturulması ve hizmetin sürdürülebilirliğinin sağlanması amacıyla işlenir. Verileriniz reklam, pazarlama veya profilleme amacıyla kullanılmaz.',
    },
    {
      heading: '4. Kişisel Verilerin Aktarılması',
      body: 'Kişisel verileriniz, yasal bir zorunluluk bulunmadıkça üçüncü kişi veya kuruluşlarla paylaşılmaz. Veriler, hizmetin teknik altyapısını oluşturan sunucularda saklanır; uygulama içinde üçüncü taraf reklam ağı veya analiz (analytics) yazılımı kullanılmamaktadır.',
    },
    {
      heading: '5. Kişisel Veri Toplamanın Yöntemi ve Hukuki Sebebi',
      body: 'Kişisel verileriniz, mobil uygulama üzerinden elektronik ortamda, doğrudan sizin tarafınızdan girilmesi suretiyle toplanır. Hukuki sebebi KVKK m.5/2(c) bir sözleşmenin kurulması veya ifasıyla doğrudan doğruya ilgili olması ve m.5/2(f) meşru menfaat hükümleridir.',
    },
    {
      heading: '6. Haklarınız (KVKK m.11)',
      body: 'KVKK\'nın 11. maddesi uyarınca; kişisel verinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içi/yurt dışında aktarıldığı üçüncü kişileri bilme, eksik/yanlış işlenmişse düzeltilmesini isteme, KVKK m.7 şartları oluştuğunda silinmesini/yok edilmesini isteme, düzeltme/silme işlemlerinin aktarılan üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işlenme sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.',
    },
    {
      heading: '7. Hesap ve Verilerin Silinmesi',
      body: 'Uygulama içinden bir firmayı sildiğinizde o firmaya ait tüm değerlendirme verileri kalıcı olarak silinir. Hesabınızın tamamen silinmesini talep etmek için 8. bölümdeki iletişim kanalını kullanabilirsiniz; talebiniz makul süre içinde yerine getirilir.',
    },
    {
      heading: '8. İletişim',
      body: 'Haklarınızı kullanmak veya sorularınız için destek@scruq.com adresinden bizimle iletişime geçebilirsiniz.',
    },
  ],
};

export const PRIVACY_POLICY_TEXT: LegalDoc = {
  title: 'Gizlilik Politikası',
  updatedAt: '20 Temmuz 2026',
  sections: [
    {
      heading: '1. Kapsam',
      body: 'Bu Gizlilik Politikası, SCRUQ Risk mobil uygulamasını ("Uygulama") kullanırken topladığımız, işlediğimiz ve sakladığımız bilgileri açıklar. Uygulamayı kullanarak bu politikayı kabul etmiş olursunuz.',
    },
    {
      heading: '2. Topladığımız Bilgiler',
      body: 'Kayıt olurken: e-posta adresi, şifre (şifrelenmiş olarak saklanır), isteğe bağlı ad soyad. Kullanım sırasında: oluşturduğunuz firma kayıtları, seçtiğiniz sektör ve girdiğiniz finansal tablo verileri (bilanço/gelir tablosu kalemleri, sektöre özel göstergeler). Cihazınızdan reklam kimliği, konum veya kişi listesi gibi başka hiçbir veri toplanmaz.',
    },
    {
      heading: '3. Bilgilerin Kullanım Amacı',
      body: 'Topladığımız bilgiler yalnızca; hesabınızı oluşturup güvenli şekilde giriş yapmanızı sağlamak, girdiğiniz verilerle sektörünüze özel risk analizinizi hesaplamak, talebiniz üzerine PDF rapor üretmek ve Uygulama\'nın çalışmasını sürdürmek amacıyla kullanılır.',
    },
    {
      heading: '4. Veri Güvenliği',
      body: 'Şifreniz geri döndürülemez biçimde şifrelenerek (hash) saklanır; düz metin olarak hiçbir yerde tutulmaz. Oturumlarınız süreli erişim jetonları (token) ile yönetilir. Firma verileriniz yalnızca kendi hesabınız altında saklanır; başka kullanıcıların verilerine erişiminiz veya sizin verilerinize onların erişimi teknik olarak mümkün değildir.',
    },
    {
      heading: '5. Veri Saklama Süresi',
      body: 'Verileriniz, hesabınız aktif olduğu sürece saklanır. Bir firmayı sildiğinizde o firmaya ait tüm değerlendirme verileri anında ve kalıcı olarak silinir. Hesap silme talebiniz üzerine tüm kişisel verileriniz sistemlerimizden kaldırılır.',
    },
    {
      heading: '6. Üçüncü Taraflarla Paylaşım',
      body: 'Verileriniz satılmaz, kiralanmaz veya pazarlama amacıyla üçüncü taraflarla paylaşılmaz. Uygulama\'da üçüncü taraf reklam ağı veya kullanım analitiği (analytics) yazılımı bulunmamaktadır.',
    },
    {
      heading: '7. Haklarınız',
      body: 'Verilerinize erişme, düzeltme, taşınabilirliğini isteme ve silinmesini talep etme hakkına sahipsiniz. Detaylı bilgi için KVKK Aydınlatma Metni\'ne bakabilir veya destek@scruq.com üzerinden bize ulaşabilirsiniz.',
    },
    {
      heading: '8. Politika Değişiklikleri',
      body: 'Bu politika zaman zaman güncellenebilir; önemli değişiklikler Uygulama içinden bildirilir. Güncel sürüm her zaman bu ekranda yer alır.',
    },
  ],
};
