/**
 * @file Placeholder style minimal untuk layar operasional internal.
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { SPACING, TOUCH_TARGET } from '@/constants/theme';

/** Style dasar daftar SCR-05 tanpa dekorasi visual khusus. */
export const internalStyles = StyleSheet.create({
  listContent: {
    padding: SPACING.base,
    gap: SPACING.md,
    flexGrow: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    minHeight: TOUCH_TARGET.PRIMARY_CTA_HEIGHT,
    minWidth: TOUCH_TARGET.MIN_SIZE,
    flex: 1,
  },
});
