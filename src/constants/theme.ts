/**
 * @file Design token tunggal (Palet Toska Medis) dengan rasio kontras WCAG 2.1 AA terverifikasi.
 * @layer Constants
 */

/** Palet warna resmi DR. MEOWW Mobile. */
export const COLORS = {
  primary: '#1E5E4E',
  primarySurface: '#E8F5F1',
  background: '#F8FAF9',
  surface: '#FFFFFF',
  textPrimary: '#1C1917',
  textSecondary: '#57534E',
  textInverse: '#FFFFFF',
  border: '#78716C',
  status: {
    normalText: '#166534',
    normalSurface: '#DCFCE7',
    warningText: '#92400E',
    warningSurface: '#FEF3C7',
    dangerText: '#B91C1C',
    dangerSurface: '#FEE2E2',
  },
} as const;

/** Ukuran target sentuh minimum untuk aksesibilitas mobile (dp/pt). */
export const TOUCH_TARGET = {
  MIN_SIZE: 44,
  PRIMARY_CTA_HEIGHT: 48,
  MIN_GAP: 8,
} as const;

/** Skala jarak antar komponen dan padding layar. */
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
} as const;

/** Skala radius sudut komponen. */
export const RADIUS = {
  sm: 6,
  md: 8,
  lg: 12,
  full: 9999,
} as const;

/** Skala ukuran huruf dasar aplikasi. */
export const TYPOGRAPHY = {
  sm: 14,
  base: 16,
  lg: 18,
  xl: 22,
} as const;
