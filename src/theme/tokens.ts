export const Colors = {
  primary: '#1E3A8A',       // Deep institutional navy
  primaryLight: '#2563EB',  // Action blue
  primarySoft: '#EFF6FF',
  accent: '#0F766E',        // Teal for active/security highlights
  accentSoft: '#F0FDFA',
  background: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  neutralSoft: '#F1F5F9',
  neutralText: '#334155',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;
