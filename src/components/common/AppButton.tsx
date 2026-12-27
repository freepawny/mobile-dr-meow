/**
 * @file Komponen tombol aksi bersama dengan ikon opsional, target sentuh >= 44/48 dp, dan aksesibilitas native.
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';

/** Varian tampilan tombol yang didukung secara konsisten di seluruh aplikasi. */
export type AppButtonVariant = 'primary' | 'outline' | 'danger';

/** Nama ikon vektor Ionicons yang valid. */
export type AppIconName = ComponentProps<typeof Ionicons>['name'];

/** Properti input untuk komponen AppButton. */
export interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  leftIcon?: AppIconName;
  rightIcon?: AppIconName;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

/**
 * Tombol aksi aksesibel yang mencegah double-submit dan mematuhi standar target sentuh RN.
 * @param props Properti tombol meliputi label, ikon, handler tekan, varian, dan status loading.
 * @returns Elemen Pressable yang memenuhi standar WCAG 2.1 AA dan TalkBack/VoiceOver.
 */
export function AppButton({
  label,
  onPress,
  variant = 'primary',
  leftIcon,
  rightIcon,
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
        ? commonStyles.dangerButton
        : commonStyles.outlineButton;

  const labelStyle =
    variant === 'outline' ? commonStyles.outlineButtonText : commonStyles.primaryButtonText;

  const contentColor = variant === 'outline' ? COLORS.primary : COLORS.textInverse;

  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [
        containerStyle,
        isDisabled ? commonStyles.disabledControl : pressed ? { opacity: 0.85 } : null,
      ]}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}>
      <View style={commonStyles.buttonContentRow}>
        {loading ? (
          <ActivityIndicator size="small" color={contentColor} />
        ) : leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={18}
            color={contentColor}
            accessible={false}
            importantForAccessibility="no"
          />
        ) : null}
        <Text style={labelStyle} allowFontScaling>
          {loading ? `Memproses: ${label}` : label}
        </Text>
        {!loading && rightIcon ? (
          <Ionicons
            name={rightIcon}
            size={18}
            color={contentColor}
            accessible={false}
            importantForAccessibility="no"
          />
        ) : null}
      </View>
    </Pressable>
  );
}
