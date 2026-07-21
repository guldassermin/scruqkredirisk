import { useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api, ApiError } from '../api/client';
import { colors, radius, spacing } from '../theme';

// SCRUQ Risk — bağımsız, satılan bir tüketici uygulaması. Giriş serbest
// kayıt (e-posta + şifre) ile yapılır; SCRUQ'nun mevcut müşteri/admin
// ilişkisiyle hiçbir bağlantısı yoktur. Görsel format SCRUQ Bütçe giriş
// ekranıyla birebir aynı (tasarım dili %100 sadık kalınır) — yalnızca
// marka metni değişir.
export default function LoginScreen({ onAuthed, onShowLegal }: {
  onAuthed: (email: string, name: string) => void;
  onShowLegal: (doc: 'kvkk' | 'privacy') => void;
}) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isSignup = mode === 'signup';

  const switchMode = () => {
    setMode((m) => (m === 'login' ? 'signup' : 'login'));
    setError('');
  };

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('E-posta ve şifre zorunludur.');
      return;
    }
    if (isSignup && password.length < 8) {
      setError('Şifre en az 8 karakter olmalı.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const data = isSignup
        ? await api.signup(email.trim(), password, name.trim())
        : await api.login(email.trim(), password);
      if (!data.token || !data.email) {
        setError(data.error || 'Bir hata oluştu.');
        return;
      }
      onAuthed(data.email, data.name ?? '');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edin.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Image source={require('../../assets/icon.png')} style={styles.logo} resizeMode="contain" />
      <Text style={styles.title}>SCRUQ Risk</Text>
      <Text style={styles.subtitle}>Kredi Risk Değerlendirme</Text>

      <View style={styles.form}>
        {isSignup && (
          <TextInput
            style={styles.input}
            placeholder="Ad Soyad (opsiyonel)"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
          />
        )}
        <TextInput
          style={styles.input}
          placeholder="E-posta"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder={isSignup ? 'Şifre (en az 8 karakter)' : 'Şifre'}
          placeholderTextColor={colors.textMuted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={submit} disabled={busy}>
          {busy ? <ActivityIndicator color={colors.bgDark} /> : <Text style={styles.buttonText}>{isSignup ? 'Hesap Oluştur' : 'Giriş Yap'}</Text>}
        </Pressable>
        <Pressable onPress={switchMode}>
          <Text style={styles.link}>
            {isSignup ? 'Zaten hesabın var mı? ' : 'Hesabın yok mu? '}
            {isSignup ? 'Giriş Yap' : 'Kayıt Ol'}
          </Text>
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  logo: { width: 88, height: 88, marginBottom: spacing.lg },
  title: { color: colors.textPrimary, fontSize: 24, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: spacing.xs, marginBottom: spacing.xxl },
  form: { width: '100%', gap: spacing.md },
  input: {
    backgroundColor: colors.bgInput,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: 15,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  buttonText: { color: colors.bgDark, fontSize: 15, fontWeight: '700' },
  link: { color: colors.primary, fontSize: 13, textAlign: 'center', marginTop: spacing.sm },
  error: { color: colors.danger, fontSize: 13 },
  legalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.xxl },
  legalLink: { color: colors.textMuted, fontSize: 11 },
  legalSep: { color: colors.textMuted, fontSize: 11 },
});
