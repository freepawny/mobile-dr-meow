/**
 * @file Design token tunggal DR. MEOWW Mobile (Sky Blue + Obsidian CTA + Soft Surface, WCAG 2.1 AA).
 * @layer Constants
 */

/** Palet warna resmi DR. MEOWW Mobile selaras dengan prototipe UI/UX baru. */
export const COLORS = {
  primary: '#236C98',
  primaryLight: '#3AB4FE',
  primaryHover: '#2E90CB',
  primarySurface: '#EDF8FF',
  primarySurfaceStrong: '#D8F0FF',
  primaryBorder: '#B0E1FF',
  ctaDark: '#111827',
  ctaDarkPressed: '#1E293B',
  heroSkyStart: '#0D8CFF',
  heroSkyMid: '#4FB6FF',
  heroSkyEnd: '#E1F3FF',
  glassStart: '#106298',
  glassMid: '#2C9ADB',
  glassEnd: '#7DD3FC',
  sunriseStart: '#F0F9FF',
  sunriseMid: '#FFF7ED',
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceSubtle: '#F1F4F8',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textInverse: '#FFFFFF',
  border: '#E5E7EA',
  borderStrong: '#CBD5E1',
  hairline: 'rgba(15, 23, 42, 0.08)',
  hairlineStrong: 'rgba(15, 23, 42, 0.14)',
  overlayDark: 'rgba(15, 23, 42, 0.36)',
  cameraBg: '#0B111B',
  cameraViewfinderBg: '#101A28',
  status: {
    normalText: '#166534',
    normalSurface: '#ECFDF3',
    normalBorder: '#A7F3D0',
    warningText: '#92400E',
    warningSurface: '#FFFBEB',
    warningBorder: '#FDE68A',
    dangerText: '#B91C1C',
    dangerSurface: '#FEF2F2',
    dangerBorder: '#FECACA',
    infoText: '#075985',
    infoSurface: '#E0F2FE',
    infoBorder: '#BAE6FD',
  },
} as const;

/** Ukuran target sentuh minimum untuk aksesibilitas mobile (dp/pt). */
export const TOUCH_TARGET = {
  MIN_SIZE: 44,
  PRIMARY_CTA_HEIGHT: 48,
  MIN_GAP: 8,
} as const;

/** Skala jarak antar komponen dan padding layar (grid 4pt). */
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
  xl: 32,
} as const;

/** Skala radius sudut komponen (soft & rounded). */
export const RADIUS = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 26,
  full: 9999,
} as const;

/** Skala ukuran huruf dasar aplikasi. */
export const TYPOGRAPHY = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 24,
  xxl: 28,
  display: 38,
} as const;

/** Token bayangan lembut (elevation) iOS/Android yang terkendali. */
export const SHADOWS = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.055,
    shadowRadius: 16,
    elevation: 2,
  },
  button: {
    shadowColor: '#236C98',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 2,
  },
  ctaDark: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 3,
  },
  dock: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
  },
  glass: {
    shadowColor: '#236C98',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 22,
    elevation: 5,
  },
  soft: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
} as const;
