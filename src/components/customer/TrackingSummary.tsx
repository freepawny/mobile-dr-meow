/**
 * @file Ringkasan micro-pills status dan readout 2 kolom pada layar Lacak Booking (Ref 05).
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import { ScrollView, Text, View } from 'react-native';
import {
  GROOMING_STATUS_ORDER,
  SERVICE_METHOD_LABELS,
} from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { BookingResponseDTO } from '@/types';

/** Properti ringkasan detail booking pada layar tracking. */
export interface TrackingSummaryProps {
  booking: BookingResponseDTO;
  branchName: string;
}

/**
 * Menampilkan strip pil status atas serta kartu ringkasan jadwal/metode booking.
 * @param props Data respons booking dan nama cabang.
 * @returns Ringkasan status & metadata booking yang aksesibel.
 */
export function TrackingSummary({ booking, branchName }: TrackingSummaryProps) {
  const stageIdx = Math.max(0, GROOMING_STATUS_ORDER.indexOf(booking.groomingStatus));
  const hasTemp = typeof booking.temperatureC === 'number';
  const tempOk = booking.isTempNormal ?? true;

  return (
    <View style={customerStyles.section}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}>
        <View style={customerStyles.microPill}>
          <View style={[customerStyles.microIcon, { backgroundColor: COLORS.primarySurface }]}>
            <Ionicons name="sparkles-outline" size={14} color={COLORS.primary} />
          </View>
          <View>
            <Text style={customerStyles.microLabel}>Tahap</Text>
            <Text style={customerStyles.microValue}>
              {stageIdx + 1} / {GROOMING_STATUS_ORDER.length}
            </Text>
          </View>
        </View>

        <View style={customerStyles.microPill}>
          <View
            style={[
              customerStyles.microIcon,
              {
                backgroundColor:
                  hasTemp && !tempOk
                    ? COLORS.status.warningSurface
                    : COLORS.status.normalSurface,
              },
            ]}>
            <Ionicons
              name={hasTemp && !tempOk ? 'warning-outline' : 'pulse-outline'}
              size={14}
              color={
                hasTemp && !tempOk ? COLORS.status.warningText : COLORS.status.normalText
              }
            />
          </View>
          <View>
            <Text style={customerStyles.microLabel}>Suhu Vital</Text>
            <Text style={customerStyles.microValue}>
              {hasTemp ? `${booking.temperatureC?.toFixed(1)}°C` : 'Belum'}
            </Text>
          </View>
        </View>

        <View style={customerStyles.microPill}>
          <View style={[customerStyles.microIcon, { backgroundColor: COLORS.surfaceSubtle }]}>
            <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
          </View>
          <View>
            <Text style={customerStyles.microLabel}>Cabang</Text>
            <Text style={customerStyles.microValue}>{branchName.replace('Cabang ', '')}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={commonStyles.card}>
        <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
          {booking.catName} — {booking.bookingCode}
        </Text>
        <Text style={commonStyles.secondaryText} allowFontScaling>
          {branchName} · {SERVICE_METHOD_LABELS[booking.serviceMethod]}
        </Text>
        <Text style={commonStyles.secondaryText} allowFontScaling>
          Jadwal: {booking.bookingDate} ({booking.timeSlot} WIB)
        </Text>
      </View>
    </View>
  );
}
