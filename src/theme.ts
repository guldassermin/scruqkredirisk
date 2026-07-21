// SCRUQ marka paleti — app/globals.css :root değişkenleriyle birebir aynı
// (panel ve mobil aynı renk çalışmasını kullanır).
export const colors = {
  primary: '#d0a755',
  primaryHover: '#b8924a',
  bgDark: '#070b16',
  bgDarker: '#04070f',
  bgCard: '#0d1424',
  bgCardHover: '#121a2e',
  bgInput: '#0a101f',
  border: 'rgba(255,255,255,0.08)',
  borderHover: 'rgba(255,255,255,0.16)',
  textPrimary: '#f4f2ec',
  textSecondary: '#c9c5bc',
  textMuted: '#9b968c',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#3b82f6',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24 } as const;
