/**
 * @file Komponen tombol aksi bersama dengan varian Sky/Obsidian/Soft/Outline/Danger dan aksesibilitas native.
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';

/** Varian tampilan tombol yang didukung secara konsisten di seluruh aplikasi. */
export type AppButtonVariant = 'primary' | 'dark' | 'soft' | 'outline' | 'danger';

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
    variant === 'dark'
      ? commonStyles.darkButton
      : variant === 'soft'
        ? commonStyles.softButton
        : variant === 'danger'
          ? commonStyles.dangerButton
          : variant === 'outline'
            ? commonStyles.outlineButton
            : commonStyles.primaryButton;

  const labelStyle =
    variant === 'soft'
      ? commonStyles.softButtonText
      : variant === 'outline'
        ? commonStyles.outlineButtonText
        : commonStyles.primaryButtonText;

  const contentColor =
    variant === 'soft'
      ? COLORS.primary
      : variant === 'outline'
        ? COLORS.textPrimary
        : COLORS.textInverse;

  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [
        containerStyle,
        isDisabled
          ? commonStyles.disabledControl
          : pressed
            ? { opacity: 0.9, transform: [{ scale: 0.97 }] }
            : null,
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
