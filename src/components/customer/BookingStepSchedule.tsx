/**
 * @file Langkah 1 form reservasi guest (cabang, 2x2 metode layanan, date strip, & wheel picker slot).
 * @layer Components
 */

import { Pressable, Text, View } from 'react-native';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { BookingDateStrip } from '@/components/customer/BookingDateStrip';
import { BookingTimeWheelPicker } from '@/components/customer/BookingTimeWheelPicker';
import {
  BRANCH_OPTIONS,
  SERVICE_METHOD_LABELS,
  SERVICE_METHOD_SUBTITLES,
} from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { BranchId, ServiceMethod, UpcomingDateOption } from '@/types';

const METHOD_IDS: readonly ServiceMethod[] = [
  'drop_off',
  'on_site',
  'pick_up_delivery',
  'house_call',
];

/** Properti input untuk langkah 1 jadwal reservasi. */
export interface BookingStepScheduleProps {
  branchId: BranchId;
  onBranchChange: (value: BranchId) => void;
  serviceMethod: ServiceMethod;
  onServiceMethodChange: (value: ServiceMethod) => void;
  upcomingDates: readonly UpcomingDateOption[];
  bookingDate: string;
  onBookingDateChange: (value: string) => void;
  timeSlot: string;
  onTimeSlotChange: (value: string) => void;
  disabled?: boolean;
}

/**
 * Menampilkan pemilih cabang, kartu metode layanan 2x2, strip tanggal, dan wheel picker jam.
 * @param props Nilai pilihan jadwal dan handler perubahan form langkah 1.
 * @returns Blok UI langkah 1 reservasi guest yang aksesibel.
 */
export function BookingStepSchedule({
  branchId,
  onBranchChange,
  serviceMethod,
  onServiceMethodChange,
  upcomingDates,
  bookingDate,
  onBookingDateChange,
  timeSlot,
  onTimeSlotChange,
  disabled = false,
}: BookingStepScheduleProps) {
  return (
    <View style={customerStyles.section}>
      <View style={commonStyles.card}>
        <Text style={commonStyles.sectionEyebrow} allowFontScaling>
          Pilih Cabang
        </Text>
        <SegmentedControl
          options={BRANCH_OPTIONS}
          selected={branchId}
          onSelect={onBranchChange}
          disabled={disabled}
          accessibilityLabel="Pilih cabang operasional"
        />

        <Text style={[commonStyles.sectionEyebrow, { marginTop: 8 }]} allowFontScaling>
          Metode Layanan
        </Text>
        <View style={customerStyles.methodGrid}>
          {METHOD_IDS.map((methodId) => {
            const isSelected = serviceMethod === methodId;
            return (
              <Pressable
                key={methodId}
                disabled={disabled}
                onPress={() => onServiceMethodChange(methodId)}
                accessibilityRole="button"
                accessibilityLabel={`Pilih ${SERVICE_METHOD_LABELS[methodId]}`}
                accessibilityState={{ selected: isSelected, disabled }}
                style={[
                  customerStyles.methodCard,
                  isSelected ? customerStyles.methodCardActive : null,
                  disabled ? customerStyles.chipDisabled : null,
                ]}>
                <Text style={customerStyles.methodTitle} allowFontScaling>
                  {SERVICE_METHOD_LABELS[methodId]}
                </Text>
                <Text style={customerStyles.methodSub} allowFontScaling>
                  {SERVICE_METHOD_SUBTITLES[methodId]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[commonStyles.sectionEyebrow, { marginTop: 8 }]} allowFontScaling>
          Pilih Tanggal
        </Text>
        <BookingDateStrip
          dates={upcomingDates}
          selectedDate={bookingDate}
          onSelect={onBookingDateChange}
          disabled={disabled}
        />
      </View>

      <BookingTimeWheelPicker
        selectedSlot={timeSlot}
        onSelect={onTimeSlotChange}
        disabled={disabled}
      />
    </View>
  );
}
