/**
 * @file Placeholder style minimal untuk layar operasional internal.
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { SPACING } from '@/constants/theme';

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
  photoPreview: {
    width: '100%',
    height: 220,
  },
});
