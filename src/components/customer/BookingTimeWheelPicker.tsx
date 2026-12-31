/**
 * @file Pemilih slot waktu vertikal bergaya wheel picker di atas latar sunrise (Ref 04).
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Text } from 'react-native';
import { TIME_SLOTS } from '@/constants/businessRules';
import { COLORS } from '@/constants/theme';
import { customerStyles } from '@/styles/customerStyles';

/** Properti input untuk komponen BookingTimeWheelPicker. */
export interface BookingTimeWheelPickerProps {
  selectedSlot: string;
  onSelect: (slot: string) => void;
  disabled?: boolean;
}

/**
 * Menampilkan wheel picker jam kedatangan vertikal dengan tombol panah atas/bawah aksesibel.
 * @param props Slot aktif dan callback pemilihan slot waktu.
 * @returns Kartu wheel picker bergradasi sunrise lembut.
 */
export function BookingTimeWheelPicker({
  selectedSlot,
  onSelect,
  disabled = false,
}: BookingTimeWheelPickerProps) {
  const currentIdx = Math.max(0, TIME_SLOTS.indexOf(selectedSlot as (typeof TIME_SLOTS)[number]));
  const visibleIndices = [currentIdx - 2, currentIdx - 1, currentIdx, currentIdx + 1, currentIdx + 2]
    .filter((i) => i >= 0 && i < TIME_SLOTS.length);

  return (
    <LinearGradient
      colors={[COLORS.sunriseStart, COLORS.sunriseMid, COLORS.surface]}
      style={customerStyles.wheelCard}>
      <Text style={customerStyles.wheelHeading} allowFontScaling>
        Pilih Jam Kedatangan (WIB)
      </Text>

      <Pressable
        disabled={disabled || currentIdx === 0}
        onPress={() => onSelect(TIME_SLOTS[Math.max(0, currentIdx - 1)])}
        accessibilityRole="button"
        accessibilityLabel="Slot waktu lebih awal"
        accessibilityState={{ disabled: disabled || currentIdx === 0 }}
        style={customerStyles.wheelArrowBtn}>
        <Ionicons
          name="chevron-up"
          size={18}
          color={currentIdx === 0 ? COLORS.borderStrong : COLORS.textSecondary}
        />
      </Pressable>

      {visibleIndices.map((idx) => {
        const slot = TIME_SLOTS[idx];
        const dist = Math.abs(idx - currentIdx);
        const isSelected = dist === 0;
        return (
          <Pressable
            key={slot}
            disabled={disabled}
            onPress={() => onSelect(slot)}
            accessibilityRole="button"
            accessibilityLabel={`Pilih slot waktu ${slot}`}
            accessibilityState={{ selected: isSelected, disabled }}
            style={[
              customerStyles.wheelSlot,
              isSelected ? customerStyles.wheelSlotSelected : null,
            ]}>
            {isSelected ? (
              <Ionicons name="time-outline" size={16} color={COLORS.textInverse} />
            ) : null}
            <Text
              allowFontScaling
              style={[
                customerStyles.wheelSlotText,
                dist === 1 ? customerStyles.wheelSlotTextNear : null,
                isSelected ? customerStyles.wheelSlotTextSelected : null,
              ]}>
              {slot}
            </Text>
          </Pressable>
        );
      })}

      <Pressable
        disabled={disabled || currentIdx === TIME_SLOTS.length - 1}
        onPress={() => onSelect(TIME_SLOTS[Math.min(TIME_SLOTS.length - 1, currentIdx + 1)])}
        accessibilityRole="button"
        accessibilityLabel="Slot waktu lebih siang"
        accessibilityState={{ disabled: disabled || currentIdx === TIME_SLOTS.length - 1 }}
        style={customerStyles.wheelArrowBtn}>
        <Ionicons
          name="chevron-down"
          size={18}
          color={currentIdx === TIME_SLOTS.length - 1 ? COLORS.borderStrong : COLORS.textSecondary}
        />
      </Pressable>
    </LinearGradient>
  );
}
