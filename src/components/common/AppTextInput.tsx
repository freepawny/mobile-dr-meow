/**
 * @file Komponen input teks bersama dengan label wajib, border kontras AA, dan live-region error.
 * @layer Components
 */

import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';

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
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.inputLabel} allowFontScaling>
        {fullLabel}
      </Text>
      <TextInput
        testID={testID}
        style={[
          commonStyles.textInput,
          multiline ? commonStyles.multilineInput : null,
          hasError ? commonStyles.textInputError : null,
          !editable ? commonStyles.textInputDisabled : null,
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
          style={commonStyles.errorAlertBox}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite">
          <Text style={commonStyles.errorAlertText} allowFontScaling>
            Perhatian: {errorMessage}
          </Text>
        </View>
      ) : helperText ? (
        <Text style={commonStyles.helperText} allowFontScaling>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}
