import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';

// A4 @72pt — lib/budget/reportHtml.ts'teki PAGE_W/PAGE_H (.rpt-page ölçüsü)
// ile birebir aynı. Ekrandaki gri zemin + gölgeli "yüzen kağıt" görünümü
// yalnızca WebView önizlemesine özgü bir arayüz detayıdır (@media print ile
// HTML'in kendi CSS'inde kalkar) — burada YAZDIRMA/PDF ÇIKTISI için kağıt
// boyutu her zaman gerçek, düz A4'tür; kenar boşluğu HTML'in kendi 2cm'lik
// içerik dolgusundan (PAD_TOP/PAD_X/PAD_BOTTOM) gelir, gölge/gri çerçeve
// çıktıya hiç yansımaz. Verilmezse expo-print varsayılan olarak US Letter
// (612×792pt) kullanır ve içerikle uyuşmayan bir kenar boşluğu oluşurdu.
const A4_PRINT_OPTIONS = {
  width: 595, height: 842,
  margins: { top: 0, right: 0, bottom: 0, left: 0 },
};

// EKRANDAKİ önizleme WebView'i (gerçek pencereye eklenmiş) meta viewport'u
// `width=595` olarak (ölçek sabitlemeden) doğru yorumluyor ve sayfayı ekrana
// güzelce sığdırıyor — buna dokunulmuyor.
//
// Yazdır/Paylaş artık expo-print'in native tarafında WKWebView.createPDF
// (Apple'ın modern, piksel-piksel doğru PDF API'si) ile üretiliyor — eski
// UIPrintPageRenderer/UIViewPrintFormatter yaklaşımının açıklanamayan ~%80
// küçültme hatasını yapısal olarak ortadan kaldırmak için native kaynağı
// yamaladık (bkz. patches/expo-print+*.patch). createPDF, sayfayı EKRAN
// (screen) render hattından yakalar — @media print YOK SAYILIR. Bu yüzden
// HTML'in kendi @media print kurallarına (gri zemin/gölgenin kalkması,
// sıfır kenar) burada, yazdırma/kaydetme anına özel bir <style> ile
// KOŞULSUZ olarak enjekte ediyoruz; ekranda gösterilen orijinal `html`'e
// dokunulmuyor.
function toPrintSafeHtml(html: string): string {
  const withViewport = html.replace(
    /<meta name="viewport" content="width=(\d+)">/,
    '<meta name="viewport" content="width=$1, initial-scale=1, maximum-scale=1, user-scalable=no">'
  );
  const printOverride = `<style>
    html, body { background: #fff !important; padding: 0 !important; }
    .rpt-page { margin: 0 !important; box-shadow: none !important; }
  </style></head>`;
  return withViewport.replace('</head>', printOverride);
}

/**
 * Rapor önce burada (WebView içinde) tam olarak görüntülenir; kullanıcı
 * gördüğünden emin olduktan sonra "Paylaş" veya "Yazdır" ile devam eder —
 * doğrudan paylaşım sayfasına atlamaz. SCRUQ Kredi Risk mobil uygulamasındaki
 * ReportPreviewScreen ile aynı şablon (bkz. mobile/src/screens/ReportPreviewScreen.tsx).
 */
export default function ReportPreviewScreen({ html, onClose }: { html: string; onClose: () => void }) {
  const [busy, setBusy] = useState<'share' | 'print' | null>(null);
  const [error, setError] = useState('');
  // iOS'ta native Paylaş/Yazdır sayfası (UIActivityViewController /
  // UIPrintInteractionController) kapandıktan sonra altındaki ekranın dokunuş
  // tepki zinciri bazen kilitli kalıyor ("Kapat" tepki vermiyor) — remountKey
  // değiştirilerek görünüm ağacı yeniden bağlanır ve bu kilit temizlenir.
  const [remountKey, setRemountKey] = useState(0);

  const share = async () => {
    setError('');
    setBusy('share');
    try {
      const { uri } = await Print.printToFileAsync({ html: toPrintSafeHtml(html), base64: false, ...A4_PRINT_OPTIONS });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Bütçe Raporu' });
      }
    } catch {
      setError('Paylaşım başlatılamadı.');
    } finally {
      setBusy(null);
      setRemountKey((k) => k + 1);
    }
  };

  const print = async () => {
    setError('');
    setBusy('print');
    try {
      await Print.printAsync({ html: toPrintSafeHtml(html), ...A4_PRINT_OPTIONS });
    } catch {
      // kullanıcı yazdırma penceresini kapattıysa da buraya düşer — hata sayılmaz
    } finally {
      setBusy(null);
      setRemountKey((k) => k + 1);
    }
  };

  return (
    <SafeAreaView key={remountKey} style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Rapor Önizleme</Text>
        <Pressable onPress={onClose} hitSlop={12}><Text style={styles.close}>Kapat</Text></Pressable>
      </View>

      <View style={styles.webviewWrap}>
        <WebView originWhitelist={['*']} source={{ html }} style={styles.webview} />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Pressable style={[styles.actionButton, styles.actionOutline]} onPress={print} disabled={busy !== null}>
          {busy === 'print' ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.actionOutlineText}>🖨️ Yazdır</Text>}
        </Pressable>
        <Pressable style={[styles.actionButton, styles.actionFilled]} onPress={share} disabled={busy !== null}>
          {busy === 'share' ? <ActivityIndicator color={colors.bgDark} /> : <Text style={styles.actionFilledText}>📤 Paylaş</Text>}
        </Pressable>
      </View>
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
  webviewWrap: { flex: 1, margin: spacing.md, borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#fff' },
  webview: { flex: 1 },
  error: { color: colors.danger, fontSize: 13, textAlign: 'center', marginBottom: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg, paddingTop: 0 },
  actionButton: { flex: 1, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
  actionOutline: { borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.bgCard },
  actionOutlineText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  actionFilled: { backgroundColor: colors.primary },
  actionFilledText: { color: colors.bgDark, fontSize: 14, fontWeight: '700' },
});
