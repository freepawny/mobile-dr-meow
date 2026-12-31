/**
 * @file StyleSheet modular untuk layar portal internal (SCR-04, SCR-05, SCR-06).
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';

/** Style modern untuk login, daftar tugas cabang, dan detail tugas role-adaptive. */
export const internalStyles = StyleSheet.create({
  listContent: {
    padding: SPACING.base,
    paddingBottom: 108,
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
  taskCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  taskCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  taskTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  taskCatName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  taskCode: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: '600',
    color: COLORS.textMuted,
    fontVariant: ['tabular-nums'],
  },
  taskMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  taskMetaText: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  filterChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  filterChip: {
    minHeight: TOUCH_TARGET.MIN_SIZE - 4,
    paddingHorizontal: 14,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: COLORS.primarySurfaceStrong,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: COLORS.primary,
  },
  photoPreview: {
    width: '100%',
    height: 210,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surfaceSubtle,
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
    gap: SPACING.xs,
  },
  dangerBoxText: {
    fontSize: TYPOGRAPHY.xs + 0.5,
    fontWeight: '600',
    color: COLORS.status.dangerText,
    lineHeight: 18,
  },
  warningBox: {
    backgroundColor: COLORS.status.warningSurface,
    borderWidth: 1,
    borderColor: COLORS.status.warningBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  warningBoxText: {
    fontSize: TYPOGRAPHY.xs + 0.5,
    fontWeight: '700',
    color: COLORS.status.warningText,
    lineHeight: 18,
  },
  successBox: {
    backgroundColor: COLORS.status.normalSurface,
    borderWidth: 1,
    borderColor: COLORS.status.normalBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  successBoxText: {
    fontSize: TYPOGRAPHY.xs + 0.5,
    fontWeight: '700',
    color: COLORS.status.normalText,
  },
  infoBox: {
    backgroundColor: COLORS.status.infoSurface,
    borderWidth: 1,
    borderColor: COLORS.status.infoBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  infoBoxText: {
    fontSize: TYPOGRAPHY.xs + 0.5,
    fontWeight: '600',
    color: COLORS.status.infoText,
    lineHeight: 18,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
});
