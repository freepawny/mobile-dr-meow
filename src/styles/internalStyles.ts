/**
 * @file StyleSheet modular untuk layar operasional internal (selaras dengan style web DR. MEOWW).
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';

/** Style modern untuk layar login dan operasional internal. */
export const internalStyles = StyleSheet.create({
  listContent: {
    padding: SPACING.base,
    paddingBottom: SPACING.xl,
    gap: SPACING.base,
    flexGrow: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  actionButtonFlex: {
    flex: 1,
    minWidth: TOUCH_TARGET.MIN_SIZE,
  },
  photoPreview: {
    width: '100%',
    height: 220,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  branchRow: {
    gap: SPACING.sm,
  },
  branchOption: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: SPACING.md,
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    ...SHADOWS.soft,
  },
  branchOptionActive: {
    borderColor: COLORS.primaryHover,
    borderWidth: 2,
    backgroundColor: COLORS.primarySurface,
  },
  branchTextActive: {
    fontSize: TYPOGRAPHY.base,
    fontWeight: '700',
    color: COLORS.primary,
  },
  switchRow: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  dangerBox: {
    backgroundColor: COLORS.status.dangerSurface,
    borderWidth: 1,
    borderColor: COLORS.status.dangerBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  dangerBoxText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
    color: COLORS.status.dangerText,
  },
  warningBox: {
    backgroundColor: COLORS.status.warningSurface,
    borderWidth: 1,
    borderColor: COLORS.status.warningBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  warningBoxText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
    color: COLORS.status.warningText,
  },
  successBox: {
    backgroundColor: COLORS.status.normalSurface,
    borderWidth: 1,
    borderColor: COLORS.status.normalBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  successBoxText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
    color: COLORS.status.normalText,
  },
});
