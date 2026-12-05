/**
 * @file Placeholder style minimal untuk layar operasional internal.
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';

/** Style dasar barebones untuk layar login dan operasional internal. */
export const internalStyles = StyleSheet.create({
  listContent: {
    padding: SPACING.base,
    gap: SPACING.md,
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
  },
  branchRow: {
    gap: SPACING.sm,
  },
  branchOption: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  branchOptionActive: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: COLORS.primarySurface,
  },
  branchTextActive: {
    fontSize: TYPOGRAPHY.base,
    fontWeight: '600',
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
    borderColor: COLORS.status.dangerText,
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
    borderColor: COLORS.status.warningText,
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
    borderColor: COLORS.status.normalText,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  successBoxText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
    color: COLORS.status.normalText,
  },
});
