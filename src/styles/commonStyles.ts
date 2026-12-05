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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexContainer: {
    flex: 1,
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  dangerButton: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    minWidth: TOUCH_TARGET.MIN_SIZE,
    backgroundColor: COLORS.status.dangerText,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledControl: {
    opacity: 0.6,
  },
  inputContainer: {
    gap: SPACING.xs,
  },
  inputLabel: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  textInput: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: TYPOGRAPHY.base,
    color: COLORS.textPrimary,
  },
  multilineInput: {
    minHeight: TOUCH_TARGET.MIN_SIZE * 2,
    textAlignVertical: 'top',
  },
  textInputError: {
    borderWidth: 1.5,
    borderColor: COLORS.status.dangerText,
  },
  textInputDisabled: {
    opacity: 0.65,
    backgroundColor: COLORS.background,
  },
  helperText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textSecondary,
  },
  errorAlertBox: {
    backgroundColor: COLORS.status.dangerSurface,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  errorAlertText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '500',
    color: COLORS.status.dangerText,
  },
  cameraModalContainer: {
    flex: 1,
    padding: SPACING.base,
    gap: SPACING.md,
    backgroundColor: COLORS.background,
  },
  cameraModalHeader: {
    minHeight: TOUCH_TARGET.PRIMARY_CTA_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  cameraPreviewBox: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cameraView: {
    flex: 1,
  },
  cameraMessageBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.base,
    gap: SPACING.md,
  },
  cameraControls: {
    gap: SPACING.sm,
  },
});
