/**
 * @file Pemilih tanggal horizontal 7 hari mendatang dengan penanda otomatis hari Jumat libur.
 * @layer Components
 */

import { Pressable, ScrollView, Text } from 'react-native';
import { customerStyles } from '@/styles/customerStyles';
import type { UpcomingDateOption } from '@/types';

/** Properti input untuk komponen BookingDateStrip. */
export interface BookingDateStripProps {
  dates: readonly UpcomingDateOption[];
  selectedDate: string;
  onSelect: (isoDate: string) => void;
  disabled?: boolean;
}

/**
 * Menampilkan strip pilihan tanggal mendatang dengan badge Libur untuk hari Jumat.
 * @param props Daftar tanggal, tanggal terpilih, dan handler pemilihan.
 * @returns ScrollView horizontal berisi tombol tanggal aksesibel.
 */
export function BookingDateStrip({
  dates,
  selectedDate,
  onSelect,
  disabled = false,
}: BookingDateStripProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={customerStyles.dateStripContent}>
      {dates.map((item) => {
        const isSelected = item.iso === selectedDate;
        return (
          <Pressable
            key={item.iso}
            disabled={disabled}
            onPress={() => onSelect(item.iso)}
            accessibilityRole="button"
            accessibilityLabel={`Pilih tanggal ${item.dayLabel} ${item.iso}${item.isFriday ? ', libur Jumat' : ''}`}
            accessibilityState={{ selected: isSelected, disabled }}
            style={[
              customerStyles.datePill,
              item.isFriday ? customerStyles.datePillFriday : null,
              isSelected
                ? item.isFriday
                  ? customerStyles.datePillFridayActive
                  : customerStyles.datePillActive
                : null,
              disabled ? customerStyles.chipDisabled : null,
            ]}>
            <Text
              allowFontScaling={false}
              style={[
                customerStyles.dateDay,
                isSelected ? customerStyles.dateTextInverse : null,
              ]}>
              {item.dayLabel}
            </Text>
            <Text
              allowFontScaling={false}
              style={[
                customerStyles.dateNum,
                isSelected ? customerStyles.dateTextInverse : null,
              ]}>
              {item.dayNumber}
            </Text>
            {item.isFriday ? (
              <Text
                allowFontScaling={false}
                style={[
                  customerStyles.dateTag,
                  isSelected ? customerStyles.dateTextInverse : null,
                ]}>
                Libur
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
