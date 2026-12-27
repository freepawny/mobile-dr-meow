/**
 * @file StyleSheet modular untuk layar customer (selaras dengan style web DR. MEOWW).
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';

/** Kumpulan style modern untuk alur Customer/Guest. */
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
    paddingHorizontal: 14,
    paddingVertical: SPACING.sm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  chipActive: {
    backgroundColor: COLORS.primarySurface,
    borderColor: COLORS.primaryHover,
  },
  chipDisabled: {
    opacity: 0.55,
  },
  flexButton: {
    flex: 1,
    minWidth: TOUCH_TARGET.MIN_SIZE,
  },
  chipText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  input: {
    minHeight: TOUCH_TARGET.MIN_SIZE,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.base,
  },
  errorBox: {
    borderWidth: 1,
    borderColor: COLORS.status.dangerBorder,
    backgroundColor: COLORS.status.dangerSurface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  errorText: {
    color: COLORS.status.dangerText,
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
  },
  infoBox: {
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    backgroundColor: COLORS.primarySurface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  infoBoxText: {
    color: COLORS.primary,
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '700',
  },
  photo: {
    width: '100%',
    height: 200,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  heroCard: {
    backgroundColor: COLORS.primarySurface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    padding: 20,
    gap: SPACING.sm,
    ...SHADOWS.soft,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  heroIconBadge: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextBlock: {
    flex: 1,
    gap: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  sectionIconBadge: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  packageTitle: {
    fontSize: TYPOGRAPHY.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
    gap: SPACING.sm,
  },
  priceValue: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '700',
    color: COLORS.primary,
    fontVariant: ['tabular-nums'],
  },
  branchMetaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  branchMetaText: {
    flex: 1,
    fontSize: TYPOGRAPHY.sm,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  metaNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  buttonStack: {
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
});
