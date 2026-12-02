/**
 * @file StyleSheet modular untuk layar customer (placeholder minimal Tahap 3).
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';

/** Kumpulan style minimal untuk alur Customer/Guest. */
export const customerStyles = StyleSheet.create({
  section: {
    gap: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  chip: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: COLORS.primarySurface,
    borderColor: COLORS.primary,
  },
  chipDisabled: {
    opacity: 0.6,
  },
  flexButton: {
    flex: 1,
    minWidth: TOUCH_TARGET.MIN_SIZE,
  },
  chipText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
  },
  input: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.base,
  },
  errorBox: {
    borderWidth: 1,
    borderColor: COLORS.status.dangerText,
    backgroundColor: COLORS.status.dangerSurface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  errorText: {
    color: COLORS.status.dangerText,
    fontSize: TYPOGRAPHY.sm,
  },
  infoBox: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySurface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  infoBoxText: {
    color: COLORS.primary,
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
  },
  photo: {
    width: '100%',
    height: 180,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
});
