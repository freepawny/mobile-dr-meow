/**
 * @file Komponen tombol aksi bersama dengan target sentuh >= 44/48 dp dan aksesibilitas native.
 * @layer Components
 */

import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING, TOUCH_TARGET } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';

/** Varian tampilan tombol yang didukung secara konsisten di seluruh aplikasi. */
export type AppButtonVariant = 'primary' | 'outline' | 'danger';

/** Properti input untuk komponen AppButton. */
export interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

/**
 * Tombol aksi aksesibel yang mencegah double-submit dan mematuhi standar target sentuh RN.
 * @param props Properti tombol meliputi label, handler tekan, varian, dan status loading.
 * @returns Elemen Pressable yang memenuhi standar WCAG 2.1 AA dan TalkBack/VoiceOver.
 */
export function AppButton({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  const containerStyle =
    variant === 'primary'
      ? commonStyles.primaryButton
      : variant === 'danger'
        ? styles.dangerButton
        : commonStyles.outlineButton;

  const labelStyle =
    variant === 'outline' ? commonStyles.outlineButtonText : commonStyles.primaryButtonText;

  const indicatorColor = variant === 'outline' ? COLORS.primary : COLORS.textInverse;

  return (
    <Pressable
      testID={testID}
      style={[containerStyle, isDisabled ? styles.disabled : null]}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}>
      <View style={styles.contentRow}>
        {loading ? (
          <ActivityIndicator size="small" color={indicatorColor} />
        ) : null}
        <Text style={labelStyle} allowFontScaling>
          {loading ? `Memproses: ${label}` : label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contentRow: {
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
  disabled: {
    opacity: 0.6,
  },
});
