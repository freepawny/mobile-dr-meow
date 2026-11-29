/**
 * @file StyleSheet modular berbasis design token DR. MEOWW Mobile.
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';

/** Kumpulan style dasar bersama untuk layar dan kartu MVP. */
export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.base,
    gap: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.base,
    gap: SPACING.sm,
  },
  title: {
    fontSize: TYPOGRAPHY.xl,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.lg,
    fontWeight: '600',
    color: COLORS.primary,
  },
  bodyText: {
    fontSize: TYPOGRAPHY.base,
    color: COLORS.textPrimary,
  },
  secondaryText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textSecondary,
  },
  primaryButton: {
    minHeight: TOUCH_TARGET.PRIMARY_CTA_HEIGHT,
    minWidth: TOUCH_TARGET.MIN_SIZE,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: TYPOGRAPHY.base,
    fontWeight: '600',
    color: COLORS.textInverse,
    textAlign: 'center',
  },
  outlineButton: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    minWidth: TOUCH_TARGET.MIN_SIZE,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButtonText: {
    fontSize: TYPOGRAPHY.base,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
  },
});
