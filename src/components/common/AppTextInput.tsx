/**
 * @file Komponen input teks bersama dengan label wajib, border kontras AA, dan live-region error.
 * @layer Components
 */

import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { COLORS, RADIUS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';

/** Properti input untuk komponen AppTextInput. */
export interface AppTextInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  errorMessage?: string | null;
  helperText?: string;
  required?: boolean;
  editable?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  multiline?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

/**
 * Input teks aksesibel dengan penanda wajib non-warna dan pesan error berfitur live region.
 * @param props Properti input teks dan validasi error.
 * @returns Elemen form field lengkap dengan label dan pesan validasi aksesibel.
 */
export function AppTextInput({
  label,
  value,
  onChangeText,
  placeholder,
  errorMessage,
  helperText,
  required = false,
  editable = true,
  secureTextEntry = false,
  keyboardType,
  autoCapitalize,
  autoComplete,
  returnKeyType,
  onSubmitEditing,
  multiline = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: AppTextInputProps) {
  const hasError = Boolean(errorMessage && errorMessage.trim().length > 0);
  const fullLabel = required ? `${label} (Wajib)` : label;

  return (
    <View style={styles.container}>
      <Text style={styles.label} allowFontScaling>
        {fullLabel}
      </Text>
      <TextInput
        testID={testID}
        style={[
          styles.input,
          multiline ? styles.multilineInput : null,
          hasError ? styles.inputError : null,
          !editable ? styles.inputDisabled : null,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textSecondary}
        editable={editable}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        multiline={multiline}
        allowFontScaling
        accessibilityLabel={accessibilityLabel ?? fullLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !editable }}
      />
      {hasError ? (
        <View
          style={styles.errorBox}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite">
          <Text style={styles.errorText} allowFontScaling>
            Perhatian: {errorMessage}
          </Text>
        </View>
      ) : helperText ? (
        <Text style={styles.helperText} allowFontScaling>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.xs,
  },
  label: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  input: {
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
  inputError: {
    borderWidth: 1.5,
    borderColor: COLORS.status.dangerText,
  },
  inputDisabled: {
    opacity: 0.65,
    backgroundColor: COLORS.background,
  },
  helperText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textSecondary,
  },
  errorBox: {
    backgroundColor: COLORS.status.dangerSurface,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  errorText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: '500',
    color: COLORS.status.dangerText,
  },
});
