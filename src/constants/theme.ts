/**
 * @file Design token tunggal (diselaraskan dengan style web DR. MEOWW: Sky Blue + Warm Grey) dengan kontras WCAG 2.1 AA.
 * @layer Constants
 */

/** Palet warna resmi DR. MEOWW Mobile (selaras dengan tema web). */
export const COLORS = {
  primary: '#236C98',
  primaryLight: '#3AB4FE',
  primaryHover: '#2E90CB',
  primarySurface: '#EDF8FF',
  primarySurfaceStrong: '#D8F0FF',
  primaryBorder: '#B0E1FF',
  background: '#F9FAFB',
  surface: '#FFFFFF',
  surfaceSubtle: '#F3F4F6',
  textPrimary: '#131927',
  textSecondary: '#4D5461',
  textMuted: '#6D717F',
  textInverse: '#FFFFFF',
  border: '#E5E7EA',
  borderStrong: '#D2D5DB',
  status: {
    normalText: '#256533',
    normalSurface: '#ECF8EF',
    normalBorder: '#A9DEB4',
    warningText: '#8C5E00',
    warningSurface: '#FFF7E6',
    warningBorder: '#FFD88A',
    dangerText: '#A9302D',
    dangerSurface: '#FDECEC',
    dangerBorder: '#F7A9A7',
    infoText: '#006AB5',
    infoSurface: '#E6F4FF',
    infoBorder: '#8ACEFF',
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
  xl: 32,
} as const;

/** Skala radius sudut komponen (selaras dengan web: soft & rounded). */
export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 18,
  xl: 24,
  full: 9999,
} as const;

/** Skala ukuran huruf dasar aplikasi. */
export const TYPOGRAPHY = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 24,
} as const;

/** Token bayangan lembut (elevation) selaras dengan --shadow-* pada web. */
export const SHADOWS = {
  card: {
    shadowColor: '#131927',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  button: {
    shadowColor: '#236C98',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 2,
  },
  soft: {
    shadowColor: '#131927',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
} as const;
