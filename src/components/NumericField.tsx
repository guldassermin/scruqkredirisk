import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

// Odaklıyken kullanıcı Türkçe yazım şekliyle (virgül ondalık) ham metni
// düzenler; odak kaybolunca "1.000.000,00" gibi binlik/kuruş ayrımlı
// gösterime döner. Parent (DashboardScreen) her zaman NOKTA ondalıklı, JS
// Number()'a uygun ham sayısal string tutar — biçimlendirme yalnızca
// burada, görüntü katmanında yapılır.
function toEditableText(value: string): string {
  return value.replace('.', ',');
}

function toRawValue(text: string): string {
  return text.replace(',', '.');
}

function formatForDisplay(value: string): string {
  const num = Number(value);
  if (value.trim() === '' || !Number.isFinite(num)) return value;
  return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
}

export default function NumericField({ label, value, onChange, hint }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [rawText, setRawText] = useState(() => toEditableText(value));

  useEffect(() => {
    if (!focused) setRawText(toEditableText(value));
  }, [value, focused]);

  const displayValue = focused ? rawText : formatForDisplay(value);

  const handleChangeText = (text: string) => {
    const cleaned = text.replace(/[^0-9,-]/g, '');
    setRawText(cleaned);
    onChange(toRawValue(cleaned));
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={displayValue}
        onChangeText={handleChangeText}
        onFocus={() => { setRawText(toEditableText(value)); setFocused(true); }}
        onBlur={() => setFocused(false)}
        keyboardType="numbers-and-punctuation"
        placeholder="0,00"
        placeholderTextColor={colors.textMuted}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.md },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 4 },
  input: {
    backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 10, paddingVertical: 9, color: colors.textPrimary, fontSize: 14,
  },
  hint: { color: colors.textMuted, fontSize: 10.5, marginTop: 3 },
});
