/**
 * @file Ringkasan booking aktif pada layar tracking customer.
 * @layer Components
 */

import { Text, View } from 'react-native';
import {
  DISPATCH_STATUS_LABELS,
  GROOMING_STATUS_LABELS,
  SERVICE_METHOD_LABELS,
} from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';
import type { BookingResponseDTO } from '@/types';

/** Properti kartu ringkasan booking untuk layar tracking. */
export interface TrackingSummaryProps {
  booking: BookingResponseDTO;
  branchName: string;
}

/**
 * Menampilkan identitas booking, jadwal, metode layanan, dan status terkini.
 * @param props Booking terbaru dan nama cabang asal.
 * @returns Kartu ringkasan booking yang aksesibel.
 */
export function TrackingSummary({ booking, branchName }: TrackingSummaryProps) {
  return (
    <View style={commonStyles.card}>
      <Text style={commonStyles.sectionTitle} accessibilityRole="header">
        {booking.catName} — {booking.bookingCode}
      </Text>
      <Text style={commonStyles.bodyText}>Cabang: {branchName}</Text>
      <Text style={commonStyles.secondaryText}>
        Jadwal: {booking.bookingDate} / {booking.timeSlot}
      </Text>
      <Text style={commonStyles.secondaryText}>
        Metode: {SERVICE_METHOD_LABELS[booking.serviceMethod]}
      </Text>
      <Text style={commonStyles.bodyText} accessibilityLiveRegion="polite">
        Status: {GROOMING_STATUS_LABELS[booking.groomingStatus]}
      </Text>
      {booking.dispatchStatus ? (
        <Text style={commonStyles.secondaryText}>
          Logistik: {DISPATCH_STATUS_LABELS[booking.dispatchStatus]}
        </Text>
      ) : null}
    </View>
  );
}
