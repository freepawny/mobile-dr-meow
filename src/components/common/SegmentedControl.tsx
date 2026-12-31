/**
 * @file Komponen SegmentedControl pill melayang yang aksesibel untuk pilihan eksklusif.
 * @layer Components
 */

import { Pressable, Text, View } from 'react-native';
import type { ChoiceOption } from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';

/** Properti input untuk komponen SegmentedControl. */
export interface SegmentedControlProps<T extends string> {
  options: readonly ChoiceOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/**
 * Menampilkan kontrol pilihan tunggal berbentuk pil tersegmentasi sesuai referensi desain 03.
 * @param props Daftar opsi, nilai terpilih, dan callback perubahan nilai.
 * @returns Bar kontrol tersegmentasi aksesibel dengan peran tablist/radiogroup.
 */
export function SegmentedControl<T extends string>({
  options,
  selected,
  onSelect,
  disabled = false,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  return (
    <View
      style={commonStyles.segTrack}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <Pressable
            key={option.value}
            disabled={disabled}
            onPress={() => onSelect(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={`Pilih ${option.label}`}
            accessibilityState={{ selected: isSelected, disabled }}
            style={[
              commonStyles.segItem,
              isSelected ? commonStyles.segItemActive : null,
              disabled ? commonStyles.disabledControl : null,
            ]}>
            <Text
              allowFontScaling
              numberOfLines={1}
              style={[commonStyles.segText, isSelected ? commonStyles.segTextActive : null]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
