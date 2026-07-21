import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { api } from './src/api/client';
import type { Company } from './src/api/types';
import { colors } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import CompaniesScreen from './src/screens/CompaniesScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import ReportPreviewScreen from './src/screens/ReportPreviewScreen';
import LegalScreen from './src/screens/LegalScreen';
import { KVKK_TEXT, PRIVACY_POLICY_TEXT } from './src/legal/content';

type Session = { email: string; name: string } | null;
type LegalDocKey = 'kvkk' | 'privacy' | null;

export default function App() {
  const [session, setSession] = useState<Session>(null);
  const [restoring, setRestoring] = useState(true);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [reportHtml, setReportHtml] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey>(null);

  useEffect(() => {
    api.restoreSession().then((s) => {
      setSession(s);
      setRestoring(false);
    });
  }, []);

  const loggedOut = () => {
    setSelectedCompany(null);
    setSession(null);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {restoring ? (
        <View style={{ flex: 1, backgroundColor: colors.bgDark, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : legalDoc ? (
        <LegalScreen doc={legalDoc === 'kvkk' ? KVKK_TEXT : PRIVACY_POLICY_TEXT} onClose={() => setLegalDoc(null)} />
      ) : !session ? (
        <LoginScreen onAuthed={(email, name) => setSession({ email, name })} onShowLegal={setLegalDoc} />
      ) : reportHtml ? (
        <ReportPreviewScreen html={reportHtml} onClose={() => setReportHtml(null)} />
      ) : selectedCompany ? (
        <DashboardScreen
          companyId={selectedCompany.id}
          companyName={selectedCompany.name}
          companySector={selectedCompany.sector}
          onBack={() => setSelectedCompany(null)}
          onShowReport={setReportHtml}
        />
      ) : (
        <CompaniesScreen email={session.email} name={session.name} onSelect={setSelectedCompany} onLoggedOut={loggedOut} onShowLegal={setLegalDoc} />
      )}
    </SafeAreaProvider>
  );
}
