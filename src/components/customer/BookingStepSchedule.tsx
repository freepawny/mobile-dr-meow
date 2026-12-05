/**
 * @file Langkah pertama form booking: pemilihan cabang, metode layanan, tanggal, dan slot waktu.
 * @layer Components
 */

import { View } from 'react-native';
import { AppTextInput } from '@/components/common/AppTextInput';
import { ChoiceGroup } from '@/components/customer/ChoiceGroup';
import {
  BRANCH_OPTIONS,
  SERVICE_METHOD_OPTIONS,
  TIME_SLOT_OPTIONS,
} from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';
import type { BranchId, ServiceMethod } from '@/types';

/** Properti langkah pertama form reservasi grooming. */
export interface BookingStepScheduleProps {
  branchId: BranchId;
  onBranchChange: (value: BranchId) => void;
  serviceMethod: ServiceMethod;
  onServiceMethodChange: (value: ServiceMethod) => void;
  bookingDate: string;
  onBookingDateChange: (value: string) => void;
  timeSlot: string;
  onTimeSlotChange: (value: string) => void;
  disabled?: boolean;
}

/**
 * Merender pilihan cabang, metode layanan, tanggal, dan slot waktu booking.
 * @param props Nilai form langkah pertama beserta callback perubahannya.
 * @returns Kartu form langkah pertama yang aksesibel.
 */
export function BookingStepSchedule({
  branchId,
  onBranchChange,
  serviceMethod,
  onServiceMethodChange,
  bookingDate,
  onBookingDateChange,
  timeSlot,
  onTimeSlotChange,
  disabled = false,
}: BookingStepScheduleProps) {
  return (
    <View style={commonStyles.card}>
      <ChoiceGroup
        title="Cabang"
        options={BRANCH_OPTIONS}
        selected={branchId}
        onSelect={onBranchChange}
        disabled={disabled}
      />
      <ChoiceGroup
        title="Metode Layanan"
        options={SERVICE_METHOD_OPTIONS}
        selected={serviceMethod}
        onSelect={onServiceMethodChange}
        disabled={disabled}
      />
      <AppTextInput
        label="Tanggal Booking (YYYY-MM-DD)"
        required
        value={bookingDate}
        onChangeText={onBookingDateChange}
        placeholder="2026-12-05"
        autoCapitalize="none"
        editable={!disabled}
        helperText="Grooming dan kurir libur setiap hari Jumat."
        accessibilityLabel="Tanggal booking format tahun-bulan-hari"
      />
      <ChoiceGroup
        title="Slot Waktu"
        options={TIME_SLOT_OPTIONS}
        selected={timeSlot}
        onSelect={onTimeSlotChange}
        disabled={disabled}
      />
    </View>
  );
}
