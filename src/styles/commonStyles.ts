/**
 * @file StyleSheet modular berbasis design token DR. MEOWW Mobile (selaras dengan style web).
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';

/** Kumpulan style dasar bersama untuk layar dan kartu MVP. */
export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.base,
    paddingBottom: SPACING.xl,
    gap: SPACING.base,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  title: {
    fontSize: TYPOGRAPHY.xl,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.lg,
    fontWeight: '700',
    color: COLORS.primary,
  },
  bodyText: {
    fontSize: TYPOGRAPHY.base,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  secondaryText: {
    fontSize: TYPOGRAPHY.sm,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  primaryButton: {
    minHeight: TOUCH_TARGET.PRIMARY_CTA_HEIGHT,
    minWidth: TOUCH_TARGET.MIN_SIZE,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.button,
  },
  primaryButtonText: {
    fontSize: TYPOGRAPHY.base,
    fontWeight: '700',
    color: COLORS.textInverse,
    textAlign: 'center',
  },
  outlineButton: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    minWidth: TOUCH_TARGET.MIN_SIZE,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  outlineButtonText: {
    fontSize: TYPOGRAPHY.base,
    fontWeight: '700',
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
    ...SHADOWS.soft,
  },
  disabledControl: {
    opacity: 0.55,
  },
  inputContainer: {
    gap: 6,
  },
  inputLabel: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  textInput: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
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
    backgroundColor: COLORS.status.dangerSurface,
  },
  textInputDisabled: {
    opacity: 0.65,
    backgroundColor: COLORS.surfaceSubtle,
  },
  helperText: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textMuted,
  },
  errorAlertBox: {
    backgroundColor: COLORS.status.dangerSurface,
    borderWidth: 1,
    borderColor: COLORS.status.dangerBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  errorAlertText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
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
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.textPrimary,
    ...SHADOWS.card,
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
