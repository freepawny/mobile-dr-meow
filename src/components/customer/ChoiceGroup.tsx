/**
 * @file Grup tombol pilihan tunggal aksesibel untuk form customer.
 * @layer Components
 */

import { Pressable, Text, View } from 'react-native';
import type { ChoiceOption } from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';

/** Properti grup pilihan tunggal dengan status terpilih dan callback perubahan. */
export interface ChoiceGroupProps<T extends string> {
  title: string;
  options: readonly ChoiceOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  disabled?: boolean;
}

/**
 * Menampilkan sekelompok chip pilihan tunggal yang aksesibel.
 * @param props Judul grup, daftar opsi, nilai terpilih, dan callback perubahan.
 * @returns Deretan tombol pilihan dengan status `selected` untuk screen reader.
 */
export function ChoiceGroup<T extends string>({
  title,
  options,
  selected,
  onSelect,
  disabled = false,
}: ChoiceGroupProps<T>) {
  return (
    <View style={customerStyles.section}>
      <Text style={commonStyles.bodyText}>{title}</Text>
      <View style={customerStyles.row}>
        {options.map((option) => {
          const isSelected = option.value === selected;
          return (
            <Pressable
              key={option.value}
              disabled={disabled}
              style={[
                customerStyles.chip,
                isSelected ? customerStyles.chipActive : null,
                disabled ? customerStyles.chipDisabled : null,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled }}
              accessibilityLabel={`Pilih ${option.label}`}
              onPress={() => onSelect(option.value)}>
              <Text style={customerStyles.chipText}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
