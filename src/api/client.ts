import * as SecureStore from 'expo-secure-store';
import type { AuthResponse, Company, FinancialInput, RiskAssessmentResponse, RiskGranularity, SectorOption, SectorType } from './types';

const TOKEN_KEY = 'scruq_risk_token';
const EMAIL_KEY = 'scruq_risk_email';
const NAME_KEY = 'scruq_risk_name';

// Dev sunucusu (bu repo) PORT=3001 ile çalışıyor. Fiziksel cihazda 'localhost'
// telefonun kendisini işaret eder — bilgisayarın LAN IP'sini kullan
// (örn. EXPO_PUBLIC_API_URL=http://192.168.1.23:3001 ile .env dosyasında).
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error ?? 'Sunucu hatası.', res.status);
  }
  return data as T;
}

async function persistAuth(data: AuthResponse) {
  if (data.token) {
    await SecureStore.setItemAsync(TOKEN_KEY, data.token);
    await SecureStore.setItemAsync(EMAIL_KEY, data.email ?? '');
    await SecureStore.setItemAsync(NAME_KEY, data.name ?? '');
  }
}

export const api = {
  async signup(email: string, password: string, name: string): Promise<AuthResponse> {
    const data = await request<AuthResponse>('/api/risk-app/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    await persistAuth(data);
    return data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const data = await request<AuthResponse>('/api/risk-app/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    await persistAuth(data);
    return data;
  },

  async logout(): Promise<void> {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(EMAIL_KEY);
    await SecureStore.deleteItemAsync(NAME_KEY);
  },

  // Uygulama yeniden açıldığında oturumu geri yükler.
  async restoreSession(): Promise<{ email: string; name: string } | null> {
    const token = await getToken();
    const email = await SecureStore.getItemAsync(EMAIL_KEY);
    const name = await SecureStore.getItemAsync(NAME_KEY);
    if (!token || !email) return null;
    return { email, name: name ?? '' };
  },

  async listSectors(): Promise<{ sectors: SectorOption[] }> {
    return request('/api/risk-app/sectors');
  },

  async listCompanies(): Promise<{ companies: Company[] }> {
    return request('/api/risk-app/companies');
  },

  async createCompany(name: string, sector: SectorType): Promise<{ company: Company } & { error?: string }> {
    return request('/api/risk-app/companies', { method: 'POST', body: JSON.stringify({ name, sector }) });
  },

  async deleteCompany(id: string): Promise<void> {
    await request(`/api/risk-app/companies?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async getAssessment(companyId: string, period: string): Promise<RiskAssessmentResponse> {
    return request<RiskAssessmentResponse>(`/api/risk-app/assessment?companyId=${encodeURIComponent(companyId)}&period=${encodeURIComponent(period)}`);
  },

  async listPeriods(companyId: string): Promise<{ plans: { id: string; period: string; granularity: string; updatedAt: string }[] }> {
    return request(`/api/risk-app/assessment/list?companyId=${encodeURIComponent(companyId)}`);
  },

  async saveAssessment(input: {
    companyId: string;
    granularity: RiskGranularity;
    period: string;
    financialInput: FinancialInput;
  }): Promise<RiskAssessmentResponse> {
    return request<RiskAssessmentResponse>('/api/risk-app/assessment', { method: 'POST', body: JSON.stringify(input) });
  },

  // Canlı analizden inşa edilmiş, SCRUQ marka kimlikli HTML rapor — mobil
  // taraf bunu expo-print ile PDF'e çevirip expo-sharing ile paylaşır.
  async getRiskReport(companyId: string, period: string): Promise<{ html: string }> {
    return request(`/api/risk-app/assessment/report?companyId=${encodeURIComponent(companyId)}&period=${encodeURIComponent(period)}`);
  },
};

export { ApiError };
